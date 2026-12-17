import ts from "typescript";

/*
 * The strings a person can read in a source file, found with the TypeScript
 * parser: string literals, template parts and JSX text. Comments,
 * identifiers and module paths are not text anyone reads. Shared by the
 * GainPeak copy guard (RD-E-50) and the Weight Units unit-word guard
 * (A4c spec §14.10).
 */

/**
 * Where a readable string stands: a plain literal or template part, a JSX
 * attribute's string value, JSX text, a string put straight into JSX
 * (`{"lb"}`), or one side of a `+` concatenation (`x + " lb"`).
 */
export type ReadableKind =
  "literal" | "jsxAttribute" | "jsxText" | "jsxExpression" | "concatenated";

export type ReadableString = { line: number; text: string; kind: ReadableKind };

/** Every string literal, template part and JSX text in one file's source. */
export function readableStrings(
  file: string,
  source: string,
): ReadableString[] {
  const sf = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const out: ReadableString[] = [];
  const isModulePath = (node: ts.Node) => {
    const p = node.parent;
    return (
      ts.isImportDeclaration(p) ||
      ts.isExportDeclaration(p) ||
      ts.isExternalModuleReference(p) ||
      ts.isLiteralTypeNode(p) ||
      (ts.isCallExpression(p) &&
        ts.isIdentifier(p.expression) &&
        p.expression.text === "require")
    );
  };
  const visit = (node: ts.Node) => {
    let text: string | null = null;
    let kind: ReadableKind = "literal";
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (!isModulePath(node)) text = node.text;
      const p = node.parent;
      if (ts.isJsxAttribute(p)) kind = "jsxAttribute";
      else if (ts.isJsxExpression(p)) kind = "jsxExpression";
      else if (
        ts.isBinaryExpression(p) &&
        p.operatorToken.kind === ts.SyntaxKind.PlusToken
      ) {
        kind = "concatenated";
      }
    } else if (
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      text = node.text;
    } else if (ts.isJsxText(node)) {
      text = node.text;
      kind = "jsxText";
    }
    if (text !== null) {
      out.push({
        line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1,
        text,
        kind,
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}
