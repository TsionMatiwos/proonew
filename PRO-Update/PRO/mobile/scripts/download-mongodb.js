import { execSync } from 'child_process';
import { createWriteStream } from 'fs';
import https from 'https';
import { join } from 'path';

const downloadMongoDB = () => {
  console.log('🔽 MongoDB Download Helper for Windows\n');

  const MONGODB_VERSIONS = {
    '7.0': {
      url: 'https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-7.0.12-signed.msi',
      filename: 'mongodb-7.0.12.msi'
    },
    '6.0': {
      url: 'https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-6.0.16-signed.msi',
      filename: 'mongodb-6.0.16.msi'
    },
    '5.0': {
      url: 'https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-5.0.26-signed.msi',
      filename: 'mongodb-5.0.26.msi'
    }
  };

  const selectedVersion = '7.0'; // Latest stable version
  const mongoConfig = MONGODB_VERSIONS[selectedVersion];

  console.log(`📥 Selected MongoDB ${selectedVersion}`);
  console.log(`📁 Download location: ${process.cwd()}\n`);

  // Check if file already exists
  const fs = require('fs');
  if (fs.existsSync(mongoConfig.filename)) {
    console.log(`✅ ${mongoConfig.filename} already exists in current directory`);
    console.log('💡 Delete the file and run again to re-download');
    return false;
  }

  console.log('🔽 Starting download...');
  console.log(`📥 URL: ${mongoConfig.url}`);
  console.log(`📄 Filename: ${mongoConfig.filename}\n`);

  return new Promise((resolve, reject) => {
    const file = createWriteStream(mongoConfig.filename);
    
    https.get(mongoConfig.url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
        return;
      }

      const totalSize = parseInt(response.headers['content-length'], 10);
      let downloadedSize = 0;

      response.on('data', (chunk) => {
        downloadedSize += chunk.length;
        const progress = Math.round((downloadedSize / totalSize) * 100);
        process.stdout.write(`\r⏳ Downloading: ${progress}% (${Math.round(downloadedSize / 1024 / 1024)}MB)`);
      });

      response.pipe(file);

      file.on('finish', () => {
        console.log('\n✅ Download completed successfully!');
        console.log(`📁 File saved as: ${mongoConfig.filename}`);
        console.log('\n🚀 Next steps:');
        console.log('1. Double-click the .msi file to install');
        console.log('2. Follow the installation wizard');
        console.log('3. Start MongoDB service after installation');
        console.log('4. Run: node scripts/setup-mongodb.js');
        resolve(true);
      });

      file.on('error', (error) => {
        console.error('\n❌ File write error:', error.message);
        reject(error);
      });

    }).on('error', (error) => {
      console.error('\n❌ Download error:', error.message);
      reject(error);
    });
  });
};

const showManualInstructions = () => {
  console.log('\n📋 Manual Download Instructions:\n');
  
  Object.entries(MONGODB_VERSIONS).forEach(([version, config]) => {
    console.log(`\n📥 MongoDB ${version}:`);
    console.log(`   Download: ${config.url}`);
    console.log(`   Filename: ${config.filename}`);
  });

  console.log('\n🌐 Alternative Download Sources:');
  console.log('1. Official MongoDB: https://www.mongodb.com/try/download/community');
  console.log('2. MongoDB Compass: https://www.mongodb.com/try/download/compass');
  console.log('3. Archive versions: https://www.mongodb.com/download-center/community');
};

// Main execution
const main = async () => {
  console.log('🔽 MongoDB Community Server Downloader\n');

  try {
    const downloaded = await downloadMongoDB();
    
    if (downloaded) {
      console.log('\n🎉 Ready to install MongoDB!');
      
      // Try to open the downloaded file
      try {
        console.log('🚀 Opening installer...');
        execSync(`start ${mongoConfig.filename}`, { stdio: 'ignore' });
      } catch (error) {
        console.log('💡 Please double-click the downloaded .msi file manually');
      }
    }
  } catch (error) {
    console.error('❌ Download failed:', error.message);
    console.log('\n📋 Showing manual download options...\n');
    showManualInstructions();
  }
};

// Handle command line arguments
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('🔽 MongoDB Download Helper\n');
  console.log('Usage: node download-mongodb.js [options]\n');
  console.log('Options:');
  console.log('  --help, -h     Show this help message');
  console.log('  --manual        Show manual download instructions only');
  console.log('\nDownloads MongoDB Community Server for Windows');
} else if (args.includes('--manual')) {
  showManualInstructions();
} else {
  main().catch(console.error);
}

export { downloadMongoDB, showManualInstructions };
