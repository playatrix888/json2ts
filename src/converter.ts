/**
 * JSON to TypeScript Interface Converter
 * Converts JSON objects into TypeScript interfaces with proper typing
 */

export interface ConverterOptions {
  rootName?: string;
  optionalFields?: boolean;
  jsdocComments?: boolean;
  prefix?: string;
}

interface PropertyInfo {
  name: string;
  type: string;
  jsdoc?: string;
  isOptional: boolean;
  nestedInterface?: string;
}

/**
 * Infers the TypeScript type from a JavaScript value
 */
function inferType(value: unknown, options: ConverterOptions, depth: number = 0): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  
  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[]';
    // Sample the first few elements to determine array type
    const sampleTypes = value.slice(0, 10).map(v => inferType(v, options, depth));
    const uniqueTypes = [...new Set(sampleTypes)];
    
    if (uniqueTypes.length === 1) {
      return `${uniqueTypes[0]}[]`;
    }
    // Union type for mixed arrays
    return `(${uniqueTypes.join(' | ')})[]`;
  }
  
  if (typeof value === 'object') {
    // Generate a nested interface name based on depth
    return `I${options.prefix || ''}${depth > 0 ? 'Nested' : ''}${depth}`;
  }
  
  switch (typeof value) {
    case 'string': return 'string';
    case 'number': return 'number';
    case 'boolean': return 'boolean';
    case 'bigint': return 'bigint';
    default: return 'unknown';
  }
}

/**
 * Generates a valid TypeScript interface name from a property name
 */
function toInterfaceName(name: string): string {
  // Remove invalid characters and capitalize
  return name
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/^(\d)/, '_$1')
    .split(/[_\s]+/)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join('');
}

/**
 * Generates JSDoc comment from a value
 */
function generateJsDoc(value: unknown): string | undefined {
  if (value === null) return '@example null';
  if (value === undefined) return '@example undefined';
  
  if (typeof value === 'string') {
    if (value.length > 50) return undefined;
    return `@example "${value.replace(/"/g, '\\"')}"`;
  }
  
  if (typeof value === 'number' || typeof value === 'boolean') {
    return `@example ${value}`;
  }
  
  return undefined;
}

/**
 * Converts a JSON object to TypeScript interface properties
 */
function objectToProperties(
  obj: Record<string, unknown>,
  options: ConverterOptions,
  depth: number = 0
): PropertyInfo[] {
  const properties: PropertyInfo[] = [];
  
  for (const [key, value] of Object.entries(obj)) {
    const type = inferType(value, options, depth);
    const property: PropertyInfo = {
      name: key,
      type,
      isOptional: options.optionalFields ?? false,
    };
    
    if (options.jsdocComments) {
      property.jsdoc = generateJsDoc(value);
    }
    
    // Handle nested objects
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const nestedName = toInterfaceName(key);
      property.type = nestedName;
      property.nestedInterface = nestedName;
    }
    
    properties.push(property);
  }
  
  return properties;
}

/**
 * Formats a property as TypeScript interface member
 */
function formatProperty(prop: PropertyInfo): string {
  const optional = prop.isOptional ? '?' : '';
  const lines: string[] = [];
  
  if (prop.jsdoc) {
    lines.push(`  /** ${prop.jsdoc} */`);
  }
  
  // Escape property names that aren't valid identifiers
  const propName = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(prop.name)
    ? prop.name
    : `"${prop.name}"`;
  
  lines.push(`  ${propName}${optional}: ${prop.type};`);
  
  return lines.join('\n');
}

/**
 * Converts a JSON object to TypeScript interfaces
 */
export function convertJsonToTypescript(
  json: unknown,
  options: ConverterOptions = {}
): string {
  const interfaces: string[] = [];
  const processedObjects = new Set<unknown>();
  
  function processObject(obj: Record<string, unknown>, interfaceName: string): void {
    if (processedObjects.has(obj)) return;
    processedObjects.add(obj);
    
    const properties = objectToProperties(obj, options, interfaces.length);
    const lines: string[] = [];
    
    lines.push(`export interface ${interfaceName} {`);
    
    // Process nested objects first
    for (const prop of properties) {
      if (prop.nestedInterface) {
        const value = obj[prop.name];
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          processObject(value as Record<string, unknown>, prop.nestedInterface);
          prop.type = prop.nestedInterface;
        }
      }
    }
    
    // Format all properties
    for (const prop of properties) {
      lines.push(formatProperty(prop));
    }
    
    lines.push('}');
    lines.push('');
    
    interfaces.unshift(lines.join('\n'));
  }
  
  const rootName = options.rootName || 'Root';
  
  if (typeof json !== 'object' || json === null) {
    // Wrap primitives in a type alias
    const type = inferType(json, options, 0);
    return `export type ${rootName} = ${type};\n`;
  }
  
  if (Array.isArray(json)) {
    // Handle root-level arrays
    const itemType = json.length > 0 
      ? inferType(json[0], options, 0)
      : 'unknown';
    
    if (typeof json[0] === 'object' && json[0] !== null) {
      // Create interface for array items
      processObject(json[0] as Record<string, unknown>, `${rootName}Item`);
      interfaces.push(`export type ${rootName} = ${rootName}Item[];`);
    } else {
      interfaces.push(`export type ${rootName} = ${type}[];`);
    }
  } else {
    processObject(json as Record<string, unknown>, rootName);
  }
  
  // Add header comment
  const header = `/**
 * Auto-generated TypeScript interfaces
 * Generated by json2ts
 * DO NOT EDIT MANUALLY
 */

`;
  
  return header + interfaces.join('\n');
}

/**
 * Parses JSON string or reads from object
 */
export function parseJson(input: string): unknown {
  try {
    return JSON.parse(input);
  } catch (error) {
    throw new Error(`Failed to parse JSON: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
