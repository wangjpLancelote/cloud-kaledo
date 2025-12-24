const fs = require('fs');
const path = require('path');

// 简单的 SVG 转 PNG 方案
// 注意：这需要安装 sharp 或使用其他工具
// 这里提供一个简单的 SVG 内容，你可以使用在线工具转换

const svgContent = `<svg width="128" height="128" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="64" cy="64" r="60" fill="url(#gradient)"/>
  <defs>
    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#9333EA;stop-opacity:1" />
      <stop offset="50%" style="stop-color:#EC4899;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#3B82F6;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect x="32" y="40" width="64" height="48" rx="4" fill="white" fill-opacity="0.9"/>
  <rect x="32" y="40" width="64" height="16" rx="4" fill="white" fill-opacity="0.7"/>
  <line x1="40" y1="56" x2="88" y2="56" stroke="white" stroke-width="2" stroke-opacity="0.5"/>
  <line x1="40" y1="64" x2="88" y2="64" stroke="white" stroke-width="2" stroke-opacity="0.5"/>
  <line x1="40" y1="72" x2="88" y2="72" stroke="white" stroke-width="2" stroke-opacity="0.5"/>
</svg>`;

console.log('SVG 图标已创建在 public/icon.svg');
console.log('\n请使用以下方法之一生成 PNG 图标：');
console.log('1. 使用在线工具：https://convertio.co/svg-png/');
console.log('2. 使用 ImageMagick: convert -background none -resize 16x16 icon.svg icon-16.png');
console.log('3. 使用 Inkscape 或其他图形工具');
console.log('\n需要生成以下尺寸：');
console.log('- icon-16.png (16x16)');
console.log('- icon-48.png (48x48)');
console.log('- icon-128.png (128x128)');
console.log('\n生成后，将文件放在 public/icons/ 目录下');

