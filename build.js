// Simple build script to bypass npm cache issues
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Create dist directory if it doesn't exist
if (!fs.existsSync('dist')) {
  fs.mkdirSync('dist');
}

// Copy HTML file
const htmlContent = fs.readFileSync('src/ui.html', 'utf8');
const cssContent = fs.readFileSync('src/styles.css', 'utf8');

// Inject CSS into HTML
const htmlWithCSS = htmlContent.replace(
  '<link rel="stylesheet" href="styles.css">',
  `<style>${cssContent}</style>`
);

fs.writeFileSync('dist/ui.html', htmlWithCSS);

console.log('✓ Build completed - HTML and CSS processed');
console.log('Note: TypeScript compilation requires dependencies to be installed');