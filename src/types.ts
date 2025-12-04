// ==================== 接口定义 ====================

export interface TestCase {
    inputs: string[];
    output: string;
}

export interface FunctionInfo {
    paramNames: string[];
    paramTypes: string[]; // 参数类型，如 []int, [][]byte, string 等
    returnType: string;
    returnFieldName: string; // 返回字段名，如 want, wantAns 等
}

export interface TestFunctionInfo {
    startLine: number;
    endLine: number;
    functionName: string;
}

