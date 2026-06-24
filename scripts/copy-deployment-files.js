import fs from 'fs';
import path from 'path';

const filesToCopy = ['.htaccess', 'web.config', '_redirects'];
const srcDir = process.cwd();
const destDir = path.join(srcDir, 'dist');

console.log('📦 Starting deployment assets post-build copy...');

if (!fs.existsSync(destDir)) {
  console.error('❌ Error: dist/ directory does not exist. Please run vite build first.');
  process.exit(1);
}

filesToCopy.forEach(file => {
  const srcPath = path.join(srcDir, file);
  const destPath = path.join(destDir, file);

  if (fs.existsSync(srcPath)) {
    try {
      fs.copyFileSync(srcPath, destPath);
      console.log(`✅ Copied ${file} -> dist/${file}`);
    } catch (err) {
      console.error(`❌ Failed to copy ${file}:`, err.message);
    }
  } else {
    console.warn(`⚠️ Warning: Source file ${file} was not found in root.`);
  }
});

console.log('🚀 Post-build copy complete!');
