#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function inferType(value, keyName = 'Root') {
  if (value === null) return 'null';
  if (Array.isArray(value)) {
    if (value.length === 0) return 'any[]';
    const itemType = inferType(value[0], keyName + 'Item');
    return `${itemType}[]`;
  }
  if (typeof value === 'object') {
    return keyName;
  }
  if (typeof value === 'string') return 'string';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  return 'any';
}

function generateInterface(obj, name = 'Root') {
  let result = `interface ${name} {\n`;
  
  for (const [key, value] of Object.entries(obj)) {
    const type = inferType(value, key.charAt(0).toUpperCase() + key.slice(1));
    result += `  ${key}: ${type};\n`;
  }
  
  result += '}\n';
  return result;
}

function generateNestedInterfaces(obj, name = 'Root') {
  let interfaces = [];
  
  function processObject(o, interfaceName) {
    let result = `interface ${interfaceName} {\n`;
    
    for (const [key, value] of Object.entries(o)) {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        const nestedName = interfaceName + key.charAt(0).toUpperCase() + key.slice(1);
        result += `  ${key}: ${nestedName};\n`;
        processObject(value, nestedName);
      } else {
        const type = inferType(value, interfaceName + key.charAt(0).toUpperCase() + key.slice(1));
        result += `  ${key}: ${type};\n`;
      }
    }
    
    result += '}\n';
    interfaces.unshift(result);
  }
  
  processObject(obj, name);
  return interfaces.join('\n');
}

// Main
const args = process.argv.slice(2);

if (args.length === 0) {
  console.error('Usage: node index.js <json-file>');
  console.error('Example: node index.js data.json');
  process.exit(1);
}

const filePath = path.resolve(args[0]);

if (!fs.existsSync(filePath)) {
  console.error(`Error: File not found: ${filePath}`);
  process.exit(1);
}

try {
  const content = fs.readFileSync(filePath, 'utf-8');
  const json = JSON.parse(content);
  
  if (typeof json !== 'object' || json === null || Array.isArray(json)) {
    console.error('Error: JSON must be an object (not array or primitive)');
    process.exit(1);
  }
  
  console.log(generateNestedInterfaces(json, 'Root'));
} catch (err) {
  console.error('Error:', err.message);
  process.exit(1);
}
