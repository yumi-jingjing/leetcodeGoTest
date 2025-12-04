// ==================== 常量定义 ====================

export const TODO_REGEX = /\/\/\s*TODO:?\s*Add\s+test\s+cases?\.?/i;
export const TEST_FUNCTION_REGEX = /func\s+Test_\w+\s*\(/;
export const TEST_FUNCTION_NAME_REGEX = /func\s+(Test_\w+)/;
export const ARGS_STRUCT_REGEX = /type\s+args\s+struct\s*\{([^}]+)\}/s;
export const TESTS_STRUCT_REGEX = /tests\s*:=\s*\[\]struct\s*\{([^}]+)\}/s;
export const FIELD_MATCH_REGEX = /(\w+)\s+([\w\[\]]+)/;
export const NAME_REGEX = /name:\s*"(\d+)"/g;

