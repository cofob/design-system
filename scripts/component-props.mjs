// Reads the real component props of the React and Svelte adapters with the TypeScript compiler.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const reactDirectories = [
  "packages/design-system-react/src",
  "packages/design-system-asciinema-player/src/react",
  "packages/design-system-markdown/src/react",
  "packages/design-system-editor/src/react",
];
const svelteDirectories = [
  "packages/design-system-svelte/src/lib/components",
  "packages/design-system-asciinema-player/src/svelte",
  "packages/design-system-markdown/src/svelte",
  "packages/design-system-editor/src/svelte",
];
// Svelte components are checked as virtual TypeScript files that contain only their instance script.
const virtualSuffix = ".props.ts";

const absoluteFiles = (directories, pattern) =>
  directories.flatMap((directory) =>
    readdirSync(path.join(root, directory))
      .filter((file) => pattern.test(file) && !file.includes(".test."))
      .map((file) => path.join(root, directory, file)),
  );

function svelteScript(file) {
  const source = readFileSync(file, "utf8");
  return [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gu)]
    .map(([, attributes, code]) => {
      // A type parameter such as `Multiple extends boolean = false` is read as its constraint.
      const [, name, constraint] = attributes.match(/generics="(\w+) extends (\w+)/u) ?? [];
      return name ? `${code}\ntype ${name} = ${constraint};` : code;
    })
    .join("\n");
}

function unwrap(node) {
  let current = node;
  while (current && (ts.isAsExpression(current) || ts.isParenthesizedExpression(current))) {
    current = current.expression;
  }
  return current;
}

/** Maps each destructured prop to the source text of its default value. */
function bindingDefaults(checker, pattern) {
  const defaults = new Map();
  if (!pattern || !ts.isObjectBindingPattern(pattern)) return defaults;
  for (const element of pattern.elements) {
    if (element.dotDotDotToken || !element.initializer) continue;
    let initializer = unwrap(element.initializer);
    if (ts.isCallExpression(initializer) && initializer.expression.getText() === "$bindable") {
      initializer = unwrap(initializer.arguments[0]);
    }
    if (!initializer) continue;
    if (ts.isIdentifier(initializer)) {
      let symbol = checker.getSymbolAtLocation(initializer);
      if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
      const constant = symbol?.valueDeclaration;
      if (constant && ts.isVariableDeclaration(constant) && constant.initializer) {
        const value = unwrap(constant.initializer);
        if (ts.isLiteralExpression(value)) initializer = value;
      }
    }
    defaults.set((element.propertyName ?? element.name).getText(), initializer.getText());
  }
  return defaults;
}

const squash = (text) => text.replaceAll(/\s+/gu, " ").trim();

/** Prints a type as its author wrote it, with aliases of literal unions expanded. */
function printTypeNode(checker, node) {
  if (ts.isParenthesizedTypeNode(node)) return `(${printTypeNode(checker, node.type)})`;
  if (ts.isConditionalTypeNode(node)) {
    return joinTypes(printTypeNode(checker, node.falseType), printTypeNode(checker, node.trueType));
  }
  if (ts.isUnionTypeNode(node)) return node.types.map((type) => printTypeNode(checker, type)).join(" | ");
  if (ts.isTypeReferenceNode(node) && !node.typeArguments) {
    let symbol = checker.getSymbolAtLocation(node.typeName);
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
    const alias = symbol?.declarations?.find(ts.isTypeAliasDeclaration);
    if (alias && !alias.getSourceFile().fileName.includes("/node_modules/")) {
      const members = ts.isUnionTypeNode(alias.type) ? alias.type.types : [alias.type];
      const isLiteral = (type) =>
        ts.isLiteralTypeNode(type) ||
        type.kind === ts.SyntaxKind.BooleanKeyword ||
        (ts.isTypeReferenceNode(type) && !type.typeArguments);
      if (members.every(isLiteral)) return printTypeNode(checker, alias.type);
    }
  }
  return squash(node.getText()).replace(/^\| /u, "");
}

function printPropertyType(checker, property, location) {
  const declarations = (property.declarations ?? []).filter(
    (node) => !node.getSourceFile().fileName.includes("/node_modules/"),
  );
  const signature = declarations.find((node) => ts.isPropertySignature(node) && node.type);
  if (signature) return printTypeNode(checker, signature.type).replace(/ \| undefined$/u, "");
  const method = declarations.find(ts.isMethodSignature);
  if (method) {
    const parameters = method.parameters.map((parameter) => squash(parameter.getText())).join(", ");
    return `(${parameters}) => ${method.type ? squash(method.type.getText()) : "void"}`;
  }
  const text = checker.typeToString(
    checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(property, location)),
    undefined,
    ts.TypeFormatFlags.NoTruncation,
  );
  return text.includes("ReactPortal") ? "ReactNode" : text;
}

/** Joins the types that two variants of the props give to one prop. */
function joinTypes(previous, printed) {
  if (!previous || previous === printed || previous === "never" || previous === "undefined") return printed;
  if (previous === "false" && printed === "true") return "boolean";
  return [previous, printed].map((type) => (type.includes("=>") ? `(${type})` : type)).join(" | ");
}

function describeProps(checker, type, location, defaults) {
  const props = new Map();
  // A union of prop shapes only exposes shared members, so read the members of every variant.
  const variants = type.isUnion() ? type.types : [type];
  for (const variant of variants) {
    for (const property of checker.getPropertiesOfType(variant)) {
      const own = (property.declarations ?? []).some(
        (declaration) => !declaration.getSourceFile().fileName.includes("/node_modules/"),
      );
      const optional =
        Boolean(property.flags & ts.SymbolFlags.Optional) ||
        variants.some((other) => !checker.getPropertyOfType(other, property.name));
      const previous = props.get(property.name);
      const printed = printPropertyType(checker, property, location);
      // One variant can forbid a prop that another variant accepts.
      const forbidden = printed === "undefined" || printed === "never";
      props.set(property.name, {
        own: own || Boolean(previous?.own),
        optional: optional || Boolean(previous?.optional),
        type: forbidden && previous ? previous.type : joinTypes(previous?.type, printed),
        defaultValue: defaults.get(property.name),
      });
    }
  }
  return props;
}

function firstDestructuredParameter(node) {
  let found;
  const visit = (current) => {
    if (found) return;
    if (ts.isFunctionLike(current) && current.parameters[0]) {
      found = current.parameters[0].name;
      return;
    }
    ts.forEachChild(current, visit);
  };
  visit(node);
  return found;
}

export function readComponentProps() {
  const svelteFiles = absoluteFiles(svelteDirectories, /\.svelte$/u);
  const virtualSources = new Map(svelteFiles.map((file) => [`${file}${virtualSuffix}`, svelteScript(file)]));
  const reactFiles = absoluteFiles(reactDirectories, /\.tsx$/u);
  const options = {
    allowImportingTsExtensions: true,
    // Read the sources, so that the result does not depend on built packages.
    paths: {
      "@cofob/design-system-css": [path.join(root, "packages/design-system-css/src/index.ts")],
      "@cofob/design-system-css/types": [path.join(root, "packages/design-system-css/src/types.ts")],
      "@cofob/design-system-asciinema-player": [
        path.join(root, "packages/design-system-asciinema-player/src/index.ts"),
      ],
      "@cofob/design-system-markdown": [path.join(root, "packages/design-system-markdown/src/index.ts")],
      "@cofob/design-system-editor": [path.join(root, "packages/design-system-editor/src/index.ts")],
    },
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    noEmit: true,
    skipLibCheck: true,
    strict: true,
    target: ts.ScriptTarget.ESNext,
    types: [],
  };
  const host = ts.createCompilerHost(options);
  const { fileExists, getSourceFile } = host;
  host.fileExists = (file) => virtualSources.has(file) || fileExists(file);
  host.getSourceFile = (file, languageVersion, ...rest) =>
    virtualSources.has(file)
      ? ts.createSourceFile(file, virtualSources.get(file), languageVersion, true)
      : getSourceFile(file, languageVersion, ...rest);
  const program = ts.createProgram([...reactFiles, ...virtualSources.keys()], options, host);
  const checker = program.getTypeChecker();

  const react = new Map();
  for (const file of reactFiles) {
    const source = program.getSourceFile(file);
    const moduleSymbol = checker.getSymbolAtLocation(source);
    for (const symbol of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) {
      if (!/^[A-Z]/u.test(symbol.name)) continue;
      const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      const declaration = target.valueDeclaration;
      if (!declaration) continue;
      const [signature] = checker.getTypeOfSymbolAtLocation(target, declaration).getCallSignatures();
      const parameter = signature?.getParameters()[0];
      if (!signature) continue;
      const type = parameter ? checker.getTypeOfSymbolAtLocation(parameter, declaration) : undefined;
      const defaults = bindingDefaults(checker, firstDestructuredParameter(declaration));
      react.set(symbol.name, type ? describeProps(checker, type, declaration, defaults) : new Map());
    }
  }

  const svelte = new Map();
  for (const file of svelteFiles) {
    const source = program.getSourceFile(`${file}${virtualSuffix}`);
    let props = new Map();
    const visit = (node) => {
      if (
        ts.isVariableDeclaration(node) &&
        node.initializer &&
        ts.isCallExpression(node.initializer) &&
        node.initializer.expression.getText() === "$props"
      ) {
        const typeNode = node.type ?? node.initializer.typeArguments?.[0];
        if (typeNode) {
          props = describeProps(
            checker,
            checker.getTypeFromTypeNode(typeNode),
            node,
            bindingDefaults(checker, node.name),
          );
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    svelte.set(path.basename(file, ".svelte"), props);
  }
  return { react, svelte };
}
