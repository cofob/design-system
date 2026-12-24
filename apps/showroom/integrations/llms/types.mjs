import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import ts from "typescript";
import { repository } from "./data.mjs";

const generated = /\.test\.tsx?$|(?:^|\/)(?:generated|\.cache)\//;

/** Reads the declarations and imports of a source file. A Svelte file counts as its script. */
function parseFile(file) {
  const text = readFileSync(file, "utf8");
  const script = file.endsWith(".svelte")
    ? [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]).join("\n")
    : text;
  const source = ts.createSourceFile(`${file}.tsx`, script, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declarations = new Map();
  const imports = new Map();
  for (const node of source.statements) {
    if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node))
      declarations.set(node.name.text, node);
    const bindings = ts.isImportDeclaration(node) ? node.importClause?.namedBindings : node.exportClause;
    if (!node.moduleSpecifier || !bindings?.elements) continue;
    for (const element of bindings.elements)
      imports.set(element.name.text, {
        name: (element.propertyName ?? element.name).text,
        from: node.moduleSpecifier.text,
      });
  }
  return { file, source, declarations, imports };
}

/** Finds the types of the packages and prints them with the members of their base types. */
export function createTypeReader(packages) {
  const files = new Map();
  for (const { path: directory, name } of packages) {
    const root = fileURLToPath(new URL(`${directory}/src/`, repository));
    const parsed = readdirSync(root, { recursive: true })
      .filter((file) => /\.(?:tsx?|svelte)$/.test(file) && !generated.test(file))
      .map((file) => parseFile(path.join(root, file)));
    files.set(name, parsed);
  }
  const isForeign = (imported) => imported && !imported.from.startsWith(".");
  const packageOf = (file) => [...files].find(([, parsed]) => parsed.includes(file))?.[0];
  const search = (packageName, name) => {
    for (const file of files.get(packageName) ?? [])
      if (!file.file.endsWith(".svelte") && file.declarations.has(name)) return { file, name };
    // A package can export a type of another package under the same name.
    const file = files.get(packageName)?.find(({ imports }) => isForeign(imports.get(name)));
    return file ? resolve(name, file) : null;
  };

  /** Follows imports to the file that declares the name. Types of other libraries give null. */
  function resolve(name, file) {
    if (file.declarations.has(name)) return { file, name };
    const imported = file.imports.get(name);
    if (!imported) return null;
    const target = imported.from.startsWith(".")
      ? packageOf(file)
      : [...files.keys()].find((key) => imported.from === key || imported.from.startsWith(`${key}/`));
    return target ? search(target, imported.name) : null;
  }

  const referenceName = (node) => {
    if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName)) return node.typeName.text;
    if (ts.isExpressionWithTypeArguments(node) && ts.isIdentifier(node.expression))
      return node.expression.text;
    return null;
  };

  const literals = (node) =>
    (ts.isUnionTypeNode(node) ? node.types : [node]).map((type) => type.getText().slice(1, -1));

  /** Lists the members of a type, or null if it is not an object type of these packages. */
  function members(node, file) {
    if (ts.isTypeLiteralNode(node) || ts.isInterfaceDeclaration(node)) {
      const own = new Map(
        node.members
          .filter((member) => member.name)
          .map((member) => [member.name.getText(), { member, file }]),
      );
      const inherited = new Map();
      for (const base of node.heritageClauses?.flatMap((clause) => [...clause.types]) ?? [])
        for (const [name, entry] of members(base, file) ?? []) inherited.set(name, entry);
      return new Map([...inherited].filter(([name]) => !own.has(name)).concat([...own]));
    }
    const name = referenceName(node);
    if (!name) return null;
    const [target, keys] = node.typeArguments ?? [];
    if ((name === "Omit" || name === "Pick") && keys) {
      const selected = new Set(literals(keys));
      const all = members(target, file);
      return all && new Map([...all].filter(([key]) => selected.has(key) === (name === "Pick")));
    }
    if (name === "Required" && target) {
      const all = members(target, file);
      return all && new Map([...all].map(([key, entry]) => [key, { ...entry, required: true }]));
    }
    const found = resolve(name, file);
    if (!found) return null;
    const declaration = found.file.declarations.get(found.name);
    return members(ts.isTypeAliasDeclaration(declaration) ? declaration.type : declaration, found.file);
  }

  /** Prints code with the original names of renamed imports, and reports the types that it uses. */
  function print(node, file, used) {
    const renames = [];
    const visit = (current) => {
      const name = referenceName(current);
      const found = name && resolve(name, file);
      if (found) {
        used.push(found);
        const identifier = ts.isTypeReferenceNode(current) ? current.typeName : current.expression;
        renames.push([identifier.getStart(), identifier.getEnd(), found.name]);
      }
      ts.forEachChild(current, visit);
    };
    visit(node);
    const offset = node.getStart();
    let text = node.getText();
    for (const [start, end, name] of renames.reverse())
      text = `${text.slice(0, start - offset)}${name}${text.slice(end - offset)}`;
    return text;
  }

  function comment(node, file) {
    const [doc] = ts.getJSDocCommentsAndTags(node);
    return doc ? `  ${file.source.text.slice(doc.pos, doc.end).replaceAll(/\n\s*/g, "\n   ")}\n` : "";
  }

  /** Follows `type A = B` to the declaration of B. */
  function followAlias(found) {
    const node = found.file.declarations.get(found.name);
    const name = ts.isTypeAliasDeclaration(node) && !node.type.typeArguments && referenceName(node.type);
    const next = name && resolve(name, found.file);
    return next ? followAlias(next) : found;
  }

  function declare(found, used, name = found.name) {
    const { file, name: declared } = followAlias(found);
    const node = file.declarations.get(declared);
    const target = ts.isTypeAliasDeclaration(node) ? node.type : node;
    const parameters = node.typeParameters
      ? `<${node.typeParameters.map((parameter) => parameter.getText()).join(", ")}>`
      : "";
    const all = parameters ? null : members(target, file);
    if (!all) {
      if (!ts.isTypeAliasDeclaration(node)) return print(node, file, used).replace(/^export /, "");
      return `type ${name}${parameters} = ${print(target, file, used).replace(/^\|\s*/, "")};`;
    }
    const lines = [...all.values()].map(({ member, file: owner, required }) => {
      const text = print(member, owner, used).replace(/[;,]?$/, ";");
      return `${comment(member, owner)}  ${required ? text.replace("?:", ":") : text}`;
    });
    return `interface ${name} {\n${lines.join("\n")}\n}`;
  }

  /** Prints the types with these names, and the types that they use. */
  function declareAll(found) {
    const queue = found.filter(Boolean);
    const printed = new Map();
    while (queue.length > 0) {
      const next = queue.shift();
      if (printed.has(next.name)) continue;
      const used = [];
      printed.set(next.name, declare(next, used));
      queue.push(...used);
    }
    return [...printed.values()];
  }

  const typeNames = (type) => {
    const names = new Set();
    const source = ts.createSourceFile("type.ts", `type T = ${type};`, ts.ScriptTarget.Latest, true);
    const visit = (node) => {
      const name = referenceName(node);
      if (name) names.add(name);
      ts.forEachChild(node, visit);
    };
    visit(source);
    return [...names];
  };

  return {
    /** Declarations of the types in the property list of a component. */
    ofProps(component, framework, types) {
      const names = [...new Set(types.flatMap(typeNames))];
      const owner = [...files.values()]
        .flat()
        .find((file) =>
          framework === "svelte"
            ? path.basename(file.file) === `${component}.svelte`
            : !file.file.endsWith(".svelte") && file.declarations.has(`${component}Props`),
        );
      return owner ? declareAll(names.map((name) => resolve(name, owner))) : [];
    },
    /** Declarations of exported types of a package, by name. A second name for a type refers to the first. */
    ofPackage(packageName, names) {
      const result = new Map();
      for (const name of names) {
        const found = search(packageName, name);
        if (!found) continue;
        const { name: original } = followAlias(found);
        const known = original !== name && names.includes(original);
        result.set(name, known ? `type ${name} = ${original};` : declare(found, [], name));
      }
      return result;
    },
    /** Properties that a Svelte component lets the parent bind. */
    bindable(component) {
      const file = [...files.values()]
        .flat()
        .find((entry) => path.basename(entry.file) === `${component}.svelte`);
      return new Set(
        [...(file?.source.text ?? "").matchAll(/(\w+)(?::\s*\w+)?\s*=\s*\$bindable\b/g)].map(
          (match) => match[1],
        ),
      );
    },
  };
}
