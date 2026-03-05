#!/usr/bin/env node

/**
 * json2ts CLI
 * Convert JSON to TypeScript interfaces
 */

import { program } from 'commander';
import * as fs from 'fs';
import { convertJsonToTypescript, parseJson } from './converter';

program
  .name('json2ts')
  .description('Convert JSON to TypeScript interfaces')
  .version('1.0.0')
  .argument('[file]', 'JSON file to convert (reads from stdin if not provided)')
  .option('-n, --name <name>', 'Root interface name', 'Root')
  .option('-o, --optional', 'Mark all fields as optional', false)
  .option('-j, --jsdoc', 'Add JSDoc comments with example values', false)
  .option('-p, --prefix <prefix>', 'Prefix for interface names', '')
  .option('-d, --dedupe', 'Deduplicate identical interfaces (coming soon)', false)
  .action((file, options) => {
    try {
      let jsonInput: string;
      
      if (file) {
        // Read from file
        if (!fs.existsSync(file)) {
          console.error(`Error: File not found: ${file}`);
          process.exit(1);
        }
        jsonInput = fs.readFileSync(file, 'utf-8');
      } else {
        // Read from stdin
        if (process.stdin.isTTY) {
          console.error('Error: No input provided. Specify a file or pipe JSON to stdin.');
          console.error('\nUsage:');
          console.error('  json2ts data.json > types.ts');
          console.error('  cat data.json | json2ts > types.ts');
          console.error('  echo \'{"name":"John"}\' | json2ts');
          process.exit(1);
        }
        jsonInput = fs.readFileSync(0, 'utf-8');
      }
      
      // Parse and convert
      const json = parseJson(jsonInput);
      const typescript = convertJsonToTypescript(json, {
        rootName: options.name,
        optionalFields: options.optional,
        jsdocComments: options.jsdoc,
        prefix: options.prefix,
      });
      
      // Output to stdout
      console.log(typescript);
    } catch (error) {
      console.error(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      process.exit(1);
    }
  });

program.parse();
