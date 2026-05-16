import User from "../models/User.js";
import bcrypt from "bcryptjs";
import csv from "csv-parser";
import fs from "fs";

// Helper function to convert year to proper format
const formatYear = (year) => {
  if (!year) return undefined;
  const yearStr = String(year).trim();
  
  // Already in correct format
  if (yearStr.match(/\d+st Year/i) || yearStr.match(/\d+nd Year/i) || 
      yearStr.match(/\d+rd Year/i) || yearStr.match(/\d+th Year/i)) {
    // Normalize case
    return yearStr.replace(/year/i, 'Year');
  }
  
  // Convert number to format
  const num = parseInt(yearStr);
  if (isNaN(num)) return yearStr;
  
  if (num === 1) return "1st Year";
  if (num === 2) return "2nd Year";
  if (num === 3) return "3rd Year";
  if (num === 4) return "4th Year";
  if (num === 5) return "5th Year";
  if (num >= 6) return "Graduate";
  
  return yearStr;
};

// Import registrar students from JSON (frontend parses CSV and sends as JSON)
export const importRegistrarStudents = async (req, res) => {
  try {
    const { students } = req.body;

    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({
        message: "Students array is required"
      });
    }

    // Process students
    const studentsToInsert = [];
    const existingEmails = new Set();
    const existingStudentIds = new Set();
    let created = 0;
    let updated = 0;
    let skipped = 0;

    // Check for existing students to avoid duplicates
    const emailsToCheck = students.map(s => s.email).filter(Boolean);
    const studentIdsToCheck = students.map(s => s.studentId || s.studentid).filter(Boolean);
    
    if (emailsToCheck.length > 0 || studentIdsToCheck.length > 0) {
      const query = {};
      if (emailsToCheck.length > 0) {
        query.email = { $in: emailsToCheck };
      }
      if (studentIdsToCheck.length > 0) {
        query.studentId = { $in: studentIdsToCheck };
      }
      
      const existingUsers = await User.find(query);
      existingUsers.forEach(user => {
        existingEmails.add(user.email.toLowerCase());
        if (user.studentId) existingStudentIds.add(user.studentId);
      });
    }

    let passwordCounter = 1;
    const paddedCounter = (num) => num.toString().padStart(3, '0');

    for (let i = 0; i < students.length; i++) {
      const row = students[i];
      
      // Normalize field names (handle both camelCase and lowercase)
      const name = row.name || row.Name;
      const email = (row.email || row.Email || '').toLowerCase().trim();
      const studentId = row.studentId || row.studentid || row.student_id || row.id;
      const registrarId = row.registrarId || row.registrarid || row.registrar_id;
      const department = row.department || row.Department;
      const year = formatYear(row.year || row.Year || row.studyyear);
      const program = row.program || row.Program;
      const status = row.status || row.Status || 'active';
      const password = row.password || row.defaultPassword || row.defaultpassword;

      if (!name || !email) {
        skipped++;
        continue;
      }

      // Skip if email or studentId already exists
      if (existingEmails.has(email) || (studentId && existingStudentIds.has(studentId))) {
        skipped++;
        continue;
      }

      // Generate password if not provided
      let finalPassword = password;
      if (!finalPassword) {
        const nameForPassword = name.toLowerCase().replace(/[^a-z0-9]/g, '');
        finalPassword = `${nameForPassword || 'student'}@${paddedCounter(passwordCounter)}`;
      }
      passwordCounter++;

      // Hash the password
      const hashedPassword = await bcrypt.hash(finalPassword, 10);

      studentsToInsert.push({
        name: name.trim(),
        email: email,
        studentId: studentId || undefined,
        registrarId: registrarId || undefined,
        department: department || undefined,
        year: year || undefined,
        program: program || undefined,
        status: status === 'active' || status === 'Active' ? 'active' : 'inactive',
        password: hashedPassword,
        role: 'Student',
        userType: 'cafe',
        isCafeStudent: true,
        canLogin: true,
        defaultLoginPassword: finalPassword, // Store for reference
        createdAt: new Date(),
        updatedAt: new Date()
      });

      created++;
    }

    // Insert students into database
    if (studentsToInsert.length > 0) {
      await User.insertMany(studentsToInsert);
    }

    res.status(201).json({
      message: `Import completed. Created: ${created}, Skipped: ${skipped}`,
      created,
      updated,
      skipped,
      total: students.length
    });

  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({
      message: "Server error during import: " + error.message
    });
  }
};

// Get import statistics
export const getImportStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'Student' });
    const cafeStudents = await User.countDocuments({ role: 'Student', userType: 'cafe' });
    const specialStudents = await User.countDocuments({ role: 'Student', userType: 'special-cafe' });
    const nonCafeStudents = await User.countDocuments({ role: 'Student', userType: 'non-cafe' });
    const firstLoginStudents = await User.countDocuments({ role: 'Student', isFirstLogin: true });

    res.json({
      totalStudents,
      cafeStudents,
      specialStudents,
      nonCafeStudents,
      firstLoginStudents,
      passwordFormat: 'name@001 (sequential numbering)'
    });

  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ 
      message: "Error getting import statistics" 
    });
  }
};
