import User from "../models/User.js";

class FaceRecognitionService {
  constructor() {
    this.SIMILARITY_THRESHOLD = 0.6; // 60% similarity threshold
    this.MAX_MATCHES = 3; // Return top 3 potential matches
  }

  /**
   * Calculate Euclidean distance between two face embeddings
   */
  calculateDistance(embedding1, embedding2) {
    if (!embedding1 || !embedding2 || embedding1.length !== embedding2.length) {
      return Infinity;
    }

    let sum = 0;
    for (let i = 0; i < embedding1.length; i++) {
      const diff = embedding1[i] - embedding2[i];
      sum += diff * diff;
    }
    return Math.sqrt(sum);
  }

  /**
   * Calculate cosine similarity between two embeddings
   */
  calculateCosineSimilarity(embedding1, embedding2) {
    if (!embedding1 || !embedding2 || embedding1.length !== embedding2.length) {
      return 0;
    }

    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }

    if (norm1 === 0 || norm2 === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  /**
   * Find matching students for a given face embedding
   */
  async findMatchingFaces(inputEmbedding, options = {}) {
    try {
      const {
        threshold = this.SIMILARITY_THRESHOLD,
        maxMatches = this.MAX_MATCHES,
        role = "Student", // Default to matching students only
        status = "active"
      } = options;

      // Validate input embedding
      if (!inputEmbedding || !Array.isArray(inputEmbedding) || inputEmbedding.length !== 128) {
        throw new Error("Invalid face embedding: must be an array of 128 numbers");
      }

      // Find all users with face embeddings (only cafe users)
      const query = { 
        faceEmbedding: { $exists: true, $ne: [] },
        role,
        status,
        isCafeStudent: true
      };

      const usersWithFaces = await User.find(query)
        .select("name email studentId role department faceEmbedding faceRegistrationDate isCafeStudent isSpecialCase")
        .lean();

      if (usersWithFaces.length === 0) {
        return {
          matches: [],
          message: "No registered faces found in the system"
        };
      }

      // Calculate similarity scores for all users
      const matches = usersWithFaces.map(user => {
        const similarity = this.calculateCosineSimilarity(inputEmbedding, user.faceEmbedding);
        const distance = this.calculateDistance(inputEmbedding, user.faceEmbedding);
        
        return {
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            studentId: user.studentId,
            role: user.role,
            department: user.department,
            faceRegistrationDate: user.faceRegistrationDate,
            isCafeStudent: user.isCafeStudent,
            isSpecialCase: user.isSpecialCase
          },
          similarity: Math.round(similarity * 100) / 100, // Round to 2 decimal places
          distance: Math.round(distance * 1000) / 1000, // Round to 3 decimal places
          confidence: this.calculateConfidence(similarity)
        };
      });

      // Filter by threshold and sort by similarity (highest first)
      const filteredMatches = matches
        .filter(match => match.similarity >= threshold)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, maxMatches);

      return {
        matches: filteredMatches,
        totalScanned: usersWithFaces.length,
        threshold: threshold,
        message: filteredMatches.length > 0 
          ? `Found ${filteredMatches.length} potential match${filteredMatches.length > 1 ? 'es' : ''}`
          : `No matches found above threshold of ${threshold}`
      };

    } catch (error) {
      console.error("Face recognition error:", error);
      throw new Error(`Face recognition failed: ${error.message}`);
    }
  }

  /**
   * Calculate confidence level based on similarity score
   */
  calculateConfidence(similarity) {
    if (similarity >= 0.9) return "Very High";
    if (similarity >= 0.8) return "High";
    if (similarity >= 0.7) return "Medium";
    if (similarity >= 0.6) return "Low";
    return "Very Low";
  }

  /**
   * Get face registration statistics
   */
  async getFaceRegistrationStats() {
    try {
      const stats = await User.aggregate([
        {
          $match: {
            faceEmbedding: { $exists: true, $ne: [] }
          }
        },
        {
          $group: {
            _id: "$role",
            count: { $sum: 1 },
            totalUsers: {
              $sum: 1
            }
          }
        }
      ]);

      const totalUsers = await User.countDocuments();
      const totalWithFaces = await User.countDocuments({
        faceEmbedding: { $exists: true, $ne: [] }
      });

      return {
        totalUsers,
        totalWithFaces,
        registrationRate: totalUsers > 0 ? Math.round((totalWithFaces / totalUsers) * 100) : 0,
        byRole: stats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {})
      };
    } catch (error) {
      console.error("Error getting face registration stats:", error);
      throw new Error(`Failed to get statistics: ${error.message}`);
    }
  }

  /**
   * Verify a specific user's face
   */
  async verifyUserFace(userId, inputEmbedding) {
    try {
      const user = await User.findById(userId).select("name email faceEmbedding");
      
      if (!user) {
        throw new Error("User not found");
      }

      if (!user.faceEmbedding || user.faceEmbedding.length === 0) {
        throw new Error("User has no registered face");
      }

      const similarity = this.calculateCosineSimilarity(inputEmbedding, user.faceEmbedding);
      const distance = this.calculateDistance(inputEmbedding, user.faceEmbedding);

      return {
        verified: similarity >= this.SIMILARITY_THRESHOLD,
        user: {
          id: user._id,
          name: user.name,
          email: user.email
        },
        similarity: Math.round(similarity * 100) / 100,
        distance: Math.round(distance * 1000) / 1000,
        confidence: this.calculateConfidence(similarity),
        threshold: this.SIMILARITY_THRESHOLD
      };

    } catch (error) {
      console.error("Face verification error:", error);
      throw new Error(`Face verification failed: ${error.message}`);
    }
  }
}

export default new FaceRecognitionService();
