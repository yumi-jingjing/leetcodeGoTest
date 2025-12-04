import * as vscode from 'vscode';

interface TestCase {
    inputs: string[];
    output: string;
}

export function activate(context: vscode.ExtensionContext) {
    let disposable = vscode.commands.registerCommand('leetcodeGoTest.generateTestCases', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('请先打开一个 Go 测试文件');
            return;
        }

        // 获取用户右键的位置（当前光标位置）
        const cursorPosition = editor.selection.active;
        const document = editor.document;
        const text = document.getText();

        // 从光标位置向上查找最近的测试函数
        const testFunctionInfo = findNearestTestFunction(text, cursorPosition.line);
        if (!testFunctionInfo) {
            vscode.window.showErrorMessage('无法找到测试函数，请确保在测试函数内部右键');
            return;
        }

        // 解析该测试函数的参数信息
        const functionInfo = parseFunctionSignatureInRange(
            text, 
            testFunctionInfo.startLine, 
            testFunctionInfo.endLine
        );
        if (!functionInfo) {
            vscode.window.showErrorMessage('无法解析测试函数参数，请确保测试函数格式正确');
            return;
        }

        // 确定插入位置：检查当前行是否是 TODO 注释
        const currentLine = document.lineAt(cursorPosition.line);
        const todoRegex = /\/\/\s*TODO:?\s*Add\s+test\s+cases?\.?/i;
        const isTodoLine = todoRegex.test(currentLine.text);
        
        // 第一步：获取输入参数（默认使用输入框）
        let inputsText: string | undefined = await vscode.window.showInputBox({
            prompt: '请输入所有测试用例的输入参数（每行一个用例）',
            placeHolder: `格式示例：\ns = "10203004", queries = [[0,7],[1,3],[4,6]]\ns = "abc", queries = [[0,1]]\n\n支持格式：\n1. 参数名 = 值, 参数名 = 值\n2. 值1, 值2, ...\n\n提示：如果内容很长，可以取消后选择从文件读取`,
            ignoreFocusOut: true
        });

        // 如果用户取消输入框，询问是否从文件读取
        if (!inputsText) {
            const useFile = await vscode.window.showQuickPick(
                [
                    { label: '从文件读取', value: 'yes' },
                    { label: '取消', value: 'no' }
                ],
                {
                    placeHolder: '是否从文件读取输入参数？'
                }
            );

            if (useFile?.value === 'yes') {
                const inputFile = await vscode.window.showOpenDialog({
                    canSelectFiles: true,
                    canSelectFolders: false,
                    canSelectMany: false,
                    openLabel: '选择输入参数文件',
                    filters: {
                        '文本文件': ['txt', 'text'],
                        '所有文件': ['*']
                    }
                });

                if (!inputFile || inputFile.length === 0) {
                    return;
                }

                try {
                    const inputDoc = await vscode.workspace.openTextDocument(inputFile[0]);
                    inputsText = inputDoc.getText();
                } catch (error) {
                    vscode.window.showErrorMessage(`读取输入参数文件失败: ${error}`);
                    return;
                }
            } else {
                return;
            }
        }

        if (!inputsText) {
            return;
        }

        // 第二步：获取输出结果（默认使用输入框）
        let outputsText: string | undefined = await vscode.window.showInputBox({
            prompt: '请输入所有测试用例的输出（每行一个输出）',
            placeHolder: `格式示例：\n[12340, 4, 9]\n[1, 2]\n\n输出数量应与输入数量一致\n\n提示：如果内容很长，可以取消后选择从文件读取`,
            ignoreFocusOut: true
        });

        // 如果用户取消输入框，询问是否从文件读取
        if (!outputsText) {
            const useFile = await vscode.window.showQuickPick(
                [
                    { label: '从文件读取', value: 'yes' },
                    { label: '取消', value: 'no' }
                ],
                {
                    placeHolder: '是否从文件读取输出结果？'
                }
            );

            if (useFile?.value === 'yes') {
                const outputFile = await vscode.window.showOpenDialog({
                    canSelectFiles: true,
                    canSelectFolders: false,
                    canSelectMany: false,
                    openLabel: '选择输出结果文件',
                    filters: {
                        '文本文件': ['txt', 'text'],
                        '所有文件': ['*']
                    }
                });

                if (!outputFile || outputFile.length === 0) {
                    return;
                }

                try {
                    const outputDoc = await vscode.workspace.openTextDocument(outputFile[0]);
                    outputsText = outputDoc.getText();
                } catch (error) {
                    vscode.window.showErrorMessage(`读取输出结果文件失败: ${error}`);
                    return;
                }
            } else {
                return;
            }
        }

        if (!outputsText) {
            return;
        }

        // 解析输入和输出
        const testCases = parseTestCasesSeparate(inputsText, outputsText, functionInfo.paramNames);
        if (testCases.length === 0) {
            vscode.window.showErrorMessage('无法解析测试用例，请检查输入和输出格式是否匹配');
            return;
        }

        // 统计当前函数中已有的测试用例数量
        const existingTestCount = countExistingTestCases(
            text, 
            testFunctionInfo.startLine, 
            testFunctionInfo.endLine,
            cursorPosition.line
        );

        // 生成测试用例代码（从下一个数字开始）
        const testCaseCode = generateTestCaseCode(
            testCases, 
            functionInfo, 
            functionInfo.paramNames.length,
            existingTestCount
        );

        // 插入代码
        await editor.edit(editBuilder => {
            if (isTodoLine) {
                // 删除 TODO 注释行，在同一位置插入代码
                editBuilder.delete(currentLine.range);
                editBuilder.insert(new vscode.Position(cursorPosition.line, 0), testCaseCode);
            } else {
                // 检查光标位置：如果光标前是 {，光标后是 }，就在光标位置插入
                const lineText = currentLine.text;
                const cursorColumn = cursorPosition.character;
                
                // 检查光标前后的字符
                const charBefore = cursorColumn > 0 ? lineText[cursorColumn - 1] : '';
                const charAfter = cursorColumn < lineText.length ? lineText[cursorColumn] : '';
                
                if (charBefore === '{' && charAfter === '}') {
                    // 光标在 {} 之间，直接在光标位置插入代码
                    editBuilder.insert(cursorPosition, '\n' + testCaseCode.trimStart());
                } else {
                    // 检查当前行是否包含 }{ 模式
                    const braceMatch = lineText.match(/(\s*)(\}\{)/);
                    if (braceMatch) {
                        // 找到 }{ 中的 { 位置，在 { 后面插入
                        const braceIndex = braceMatch.index! + braceMatch[1].length + 1; // { 的位置
                        editBuilder.insert(new vscode.Position(cursorPosition.line, braceIndex), '\n' + testCaseCode.trimStart());
                    } else {
                        // 在光标所在行插入代码（替换当前行或插入新行）
                        const trimmedLineText = lineText.trim();
                        if (trimmedLineText === '' || trimmedLineText === '}') {
                            // 空行或只有右大括号，在当前行插入
                            editBuilder.insert(new vscode.Position(cursorPosition.line, 0), testCaseCode);
                        } else {
                            // 当前行有内容，在下一行插入
                            editBuilder.insert(new vscode.Position(cursorPosition.line + 1, 0), testCaseCode);
                        }
                    }
                }
            }
        });

        vscode.window.showInformationMessage(`成功生成 ${testCases.length} 个测试用例`);
    });

    context.subscriptions.push(disposable);
}

interface FunctionInfo {
    paramNames: string[];
    paramTypes: string[]; // 参数类型，如 []int, [][]byte, string 等
    returnType: string;
    returnFieldName: string; // 返回字段名，如 want, wantAns 等
}

interface TestFunctionInfo {
    startLine: number;
    endLine: number;
    functionName: string;
}

// 从光标位置向上查找最近的测试函数
function findNearestTestFunction(text: string, cursorLine: number): TestFunctionInfo | null {
    const lines = text.split('\n');
    
    // 从光标位置向上查找测试函数定义
    let testFunctionStart = -1;
    let braceCount = 0;
    let inFunction = false;
    
    for (let i = cursorLine; i >= 0; i--) {
        const line = lines[i];
        
        // 查找测试函数定义：func Test_xxx(t *testing.T)
        const testFuncMatch = line.match(/func\s+Test_\w+\s*\(/);
        if (testFuncMatch) {
            testFunctionStart = i;
            inFunction = true;
            break;
        }
    }
    
    if (testFunctionStart === -1) {
        return null;
    }
    
    // 查找函数结束位置（匹配大括号）
    let functionEnd = testFunctionStart;
    braceCount = 0;
    let foundOpeningBrace = false;
    
    for (let i = testFunctionStart; i < lines.length; i++) {
        const line = lines[i];
        
        for (const char of line) {
            if (char === '{') {
                braceCount++;
                foundOpeningBrace = true;
            } else if (char === '}') {
                braceCount--;
                if (foundOpeningBrace && braceCount === 0) {
                    functionEnd = i;
                    return {
                        startLine: testFunctionStart,
                        endLine: functionEnd,
                        functionName: lines[testFunctionStart].match(/func\s+(Test_\w+)/)?.[1] || ''
                    };
                }
            }
        }
    }
    
    return {
        startLine: testFunctionStart,
        endLine: lines.length - 1,
        functionName: lines[testFunctionStart].match(/func\s+(Test_\w+)/)?.[1] || ''
    };
}

// 在指定范围内解析函数签名
function parseFunctionSignatureInRange(text: string, startLine: number, endLine: number): FunctionInfo | null {
    const lines = text.split('\n');
    const rangeText = lines.slice(startLine, endLine + 1).join('\n');
    
    // 从 args struct 中提取参数名和类型
    const argsStructRegex = /type\s+args\s+struct\s*\{([^}]+)\}/s;
    const argsMatch = rangeText.match(argsStructRegex);
    
    if (!argsMatch) {
        return null;
    }

    const paramNames: string[] = [];
    const paramTypes: string[] = [];
    const paramLines = argsMatch[1].trim().split('\n');
    
    for (const line of paramLines) {
        const trimmed = line.trim();
        if (trimmed) {
            // 提取字段名和类型，例如：nums []int -> nums, []int
            // 或者：matrix [][]byte -> matrix, [][]byte
            const fieldMatch = trimmed.match(/(\w+)\s+([\w\[\]]+)/);
            if (fieldMatch) {
                paramNames.push(fieldMatch[1]);
                paramTypes.push(fieldMatch[2]);
            }
        }
    }

    // 从 tests struct 中提取返回字段名和类型
    // 查找 tests := []struct { ... } 中的字段定义
    const testsStructRegex = /tests\s*:=\s*\[\]struct\s*\{([^}]+)\}/s;
    const testsMatch = rangeText.match(testsStructRegex);
    
    let returnFieldName = 'want'; // 默认值
    let returnType = 'int'; // 默认值
    
    if (testsMatch) {
        const structFields = testsMatch[1];
        // 查找返回字段（通常是 want, wantAns 等，但不是 name 和 args）
        const fieldLines = structFields.split('\n');
        for (const line of fieldLines) {
            const trimmed = line.trim();
            if (trimmed && !trimmed.startsWith('name') && !trimmed.startsWith('args')) {
                // 这可能是返回字段
                // 匹配格式：字段名 类型（类型可能是 []string, []int, int, string 等）
                const fieldMatch = trimmed.match(/(\w+)\s+([\w\[\]]+)/);
                if (fieldMatch) {
                    const fieldName = fieldMatch[1];
                    const fieldType = fieldMatch[2];
                    // 如果字段名包含 want，认为是返回字段
                    if (fieldName.toLowerCase().includes('want')) {
                        returnFieldName = fieldName;
                        returnType = fieldType;
                        break;
                    }
                }
            }
        }
    } else {
        // 如果没找到 tests struct，尝试从 want 字段获取（向后兼容）
        const wantTypeMatch = rangeText.match(/(want\w*)\s+([\w\[\]]+)/);
        if (wantTypeMatch) {
            returnFieldName = wantTypeMatch[1];
            returnType = wantTypeMatch[2];
        }
    }

    return { paramNames, paramTypes, returnType, returnFieldName };
}

// 分别解析输入和输出
function parseTestCasesSeparate(inputsText: string, outputsText: string, paramNames: string[]): TestCase[] {
    const inputLines = inputsText.split('\n').filter(line => line.trim() && !line.trim().startsWith('//'));
    const outputLines = outputsText.split('\n').filter(line => line.trim() && !line.trim().startsWith('//'));
    
    const testCases: TestCase[] = [];
    const maxLines = Math.max(inputLines.length, outputLines.length);
    
    for (let i = 0; i < maxLines; i++) {
        const inputLine = inputLines[i]?.trim() || '';
        const outputLine = outputLines[i]?.trim() || '';
        
        if (!inputLine || !outputLine) {
            continue;
        }
        
        // 解析输入参数
        const inputs = parseInputParameters(inputLine, paramNames);
        
        if (inputs.length === paramNames.length) {
            testCases.push({
                inputs,
                output: outputLine
            });
        }
    }
    
    return testCases;
}

// 解析输入参数，支持两种格式：
// 1. 参数名 = 值, 参数名 = 值 (例如: s = "10203004", queries = [[0,7],[1,3],[4,6]])
// 2. 值1, 值2, ... (例如: "10203004", [[0,7],[1,3],[4,6]])
function parseInputParameters(inputLine: string, paramNames: string[]): string[] {
    const inputs: string[] = new Array(paramNames.length).fill('');
    
    // 检查是否包含等号，决定使用哪种解析方式
    const hasEquals = inputLine.includes('=');
    
    if (hasEquals) {
        // 格式1：带参数名的格式
        let remainingLine = inputLine;
        let foundCount = 0;
        
        for (let i = 0; i < paramNames.length; i++) {
            const paramName = paramNames[i];
            // 查找参数名和等号
            const paramRegex = new RegExp(`\\b${paramName}\\s*=\\s*`, 'i');
            const match = remainingLine.match(paramRegex);
            
            if (match && match.index !== undefined) {
                // 找到参数名的位置
                const startPos = match.index + match[0].length;
                // 从等号后开始提取值
                let value = '';
                let depth = 0;
                let inString = false;
                let stringChar = '';
                
                for (let j = startPos; j < remainingLine.length; j++) {
                    const char = remainingLine[j];
                    
                    // 处理字符串
                    if ((char === '"' || char === "'") && (j === startPos || remainingLine[j - 1] !== '\\')) {
                        if (!inString) {
                            inString = true;
                            stringChar = char;
                            value += char;
                        } else if (char === stringChar) {
                            inString = false;
                            value += char;
                        } else {
                            value += char;
                        }
                        continue;
                    }
                    
                    if (inString) {
                        value += char;
                        continue;
                    }
                    
                    // 处理嵌套结构
                    if (char === '[' || char === '(' || char === '{') {
                        depth++;
                        value += char;
                    } else if (char === ']' || char === ')' || char === '}') {
                        depth--;
                        value += char;
                    } else if (char === ',' && depth === 0) {
                        // 遇到顶层逗号，检查是否是下一个参数
                        const nextPart = remainingLine.substring(j + 1).trim();
                        // 检查下一个部分是否以参数名开头
                        let isNextParam = false;
                        for (const nextParamName of paramNames) {
                            if (nextPart.startsWith(nextParamName + ' =') || nextPart.startsWith(nextParamName + '=')) {
                                isNextParam = true;
                                break;
                            }
                        }
                        if (isNextParam) {
                            // 这是下一个参数的开始
                            break;
                        } else {
                            value += char;
                        }
                    } else {
                        value += char;
                    }
                }
                
                inputs[i] = value.trim();
                foundCount++;
                
                // 更新剩余部分，继续查找下一个参数
                const paramEndPos = startPos + value.length;
                remainingLine = remainingLine.substring(paramEndPos);
            }
        }
        
        // 如果找到了所有命名参数，返回结果
        if (foundCount === paramNames.length && inputs.every(v => v !== '')) {
            return inputs;
        }
    } else {
        // 格式2：不带参数名的格式，按顺序解析
        const values = parseInputs(inputLine, paramNames.length);
        if (values.length === paramNames.length) {
            return values;
        }
    }
    
    // 如果解析失败，返回空数组
    return inputs;
}

function parseTestCases(input: string, paramNames: string[]): TestCase[] {
    const lines = input.split('\n').filter(line => line.trim());
    const testCases: TestCase[] = [];

    for (const line of lines) {
        let trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('//')) continue;

        // 清理 LeetCode 格式：移除 "参数名 = " 这样的前缀
        // 例如：nums = [1,2,3], goal = 4 => 2
        for (const paramName of paramNames) {
            const prefixRegex = new RegExp(`\\b${paramName}\\s*=\\s*`, 'gi');
            trimmed = trimmed.replace(prefixRegex, '');
        }
        // 移除其他可能的参数名前缀（如 "Input:"）
        trimmed = trimmed.replace(/^(Input|输入)[:\s]*/i, '');
        trimmed = trimmed.replace(/^(Output|输出)[:\s]*/i, '');

        // 支持多种格式：
        // 1. "输入1,输入2,... => 输出" (推荐)
        // 2. "输入1,输入2,...,输出" (最后一个为输出)
        
        let inputs: string[] = [];
        let output = '';
        
        // 优先尝试 => 格式
        const arrowMatch = trimmed.match(/^(.+?)\s*=>\s*(.+)$/);
        if (arrowMatch) {
            const inputsStr = arrowMatch[1].trim();
            output = arrowMatch[2].trim();
            inputs = parseInputs(inputsStr, paramNames.length);
        } else {
            // 尝试按逗号分割（最后一个为输出）
            const parts = splitByComma(trimmed);
            if (parts.length >= paramNames.length + 1) {
                inputs = parts.slice(0, paramNames.length);
                output = parts[parts.length - 1].trim();
            } else if (parts.length === paramNames.length) {
                // 如果参数数量正好，可能输出在下一行或者格式不对
                continue;
            }
        }
        
        // 验证解析结果
        if (inputs.length === paramNames.length && output) {
            testCases.push({
                inputs,
                output
            });
        }
    }

    return testCases;
}

function parseInputs(inputStr: string, expectedCount: number): string[] {
    const inputs: string[] = [];
    let current = '';
    let depth = 0; // 用于跟踪括号/方括号的嵌套深度
    
    for (let i = 0; i < inputStr.length; i++) {
        const char = inputStr[i];
        
        if (char === '[' || char === '(' || char === '{') {
            depth++;
            current += char;
        } else if (char === ']' || char === ')' || char === '}') {
            depth--;
            current += char;
        } else if (char === ',' && depth === 0) {
            if (current.trim()) {
                inputs.push(current.trim());
                current = '';
            }
        } else {
            current += char;
        }
    }
    
    if (current.trim()) {
        inputs.push(current.trim());
    }
    
    return inputs;
}

function splitByComma(str: string): string[] {
    const parts: string[] = [];
    let current = '';
    let depth = 0;
    
    for (let i = 0; i < str.length; i++) {
        const char = str[i];
        
        if (char === '[' || char === '(' || char === '{') {
            depth++;
            current += char;
        } else if (char === ']' || char === ')' || char === '}') {
            depth--;
            current += char;
        } else if (char === ',' && depth === 0) {
            parts.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    
    if (current.trim()) {
        parts.push(current.trim());
    }
    
    return parts;
}

// 统计已有的测试用例数量
function countExistingTestCases(text: string, startLine: number, endLine: number, cursorLine: number): number {
    const lines = text.split('\n');
    const rangeText = lines.slice(startLine, Math.min(cursorLine + 1, endLine + 1)).join('\n');
    
    // 查找所有 name: "数字" 的模式
    const nameRegex = /name:\s*"(\d+)"/g;
    let maxNumber = 0;
    let match;
    
    while ((match = nameRegex.exec(rangeText)) !== null) {
        const num = parseInt(match[1], 10);
        if (num > maxNumber) {
            maxNumber = num;
        }
    }
    
    return maxNumber;
}

function generateTestCaseCode(testCases: TestCase[], functionInfo: FunctionInfo, paramCount: number, startIndex: number = 0): string {
    let code = '';
    
    for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        const name = String(startIndex + i + 1);
        
        code += `\t\t{\n`;
        code += `\t\t\tname: "${name}",\n`;
        code += `\t\t\targs: args{\n`;
        
        // 生成参数
        for (let j = 0; j < functionInfo.paramNames.length; j++) {
            const paramName = functionInfo.paramNames[j];
            let inputValue = testCase.inputs[j] || '';
            
            // 清理输入值（移除多余空格）
            inputValue = inputValue.trim();
            
            // 转换数组格式：从 [1,2,3] 转换为 []int{1,2,3}
            const paramType = functionInfo.paramTypes[j] || '';
            inputValue = convertToGoArrayFormat(inputValue, functionInfo.paramNames[j], paramType, functionInfo);
            
            code += `\t\t\t\t${paramName}: ${inputValue},\n`;
        }
        
        code += `\t\t\t},\n`;
        // 转换输出值的格式
        const outputValue = convertToGoArrayFormat(testCase.output.trim(), functionInfo.returnFieldName, functionInfo.returnType, functionInfo);
        code += `\t\t\t${functionInfo.returnFieldName}: ${outputValue},\n`;
        code += `\t\t},\n`;
    }
    
    return code;
}

// 将 LeetCode 数组格式转换为 Go 格式
// [1,2,3] -> []int{1,2,3}
// [[1,2],[3,4]] -> [][]int{{1,2},{3,4}}
// ["a","b"] -> []string{"a","b"}
// [["1","0"]] -> [][]byte{{'1','0'}} (如果类型是 [][]byte)
function convertToGoArrayFormat(value: string, paramName: string, paramType: string, functionInfo: FunctionInfo): string {
    // 如果已经是 Go 格式（包含类型声明），直接返回
    if (value.includes('[]') && value.includes('{') && !value.startsWith('[')) {
        return value;
    }
    
    // 检查是否是数组格式 [ ... ]
    const trimmed = value.trim();
    if (!trimmed.startsWith('[')) {
        return value; // 不是数组，直接返回（如整数、字符串等）
    }
    
    // 从参数类型中提取元素类型
    // 例如：[][]byte -> byte, []string -> string, [][]int -> int
    let expectedElementType = '';
    if (paramType) {
        // 提取基础类型（去掉所有的 [] 前缀）
        const baseTypeMatch = paramType.match(/(\w+)$/);
        if (baseTypeMatch) {
            expectedElementType = baseTypeMatch[1];
        }
    }
    
    // 检测数组元素类型（通过第一个元素判断）
    let detectedElementType = detectArrayElementType(trimmed);
    
    // 如果参数类型是 byte，但检测到的是 string，需要特殊处理
    // 例如：输入 [["1","0"]]，类型是 [][]byte，需要转换为 [][]byte{{'1','0'}}
    if (expectedElementType === 'byte' && detectedElementType === 'string') {
        detectedElementType = 'byte';
    }
    
    // 递归转换数组
    return convertArrayRecursive(trimmed, detectedElementType, 0, expectedElementType === 'byte');
}

// 检测数组元素类型
function detectArrayElementType(arrayStr: string): string {
    // 移除外层括号，获取第一个元素
    let content = arrayStr.substring(1, arrayStr.length - 1).trim();
    
    // 检查是否是字符串数组
    if (content.startsWith('"') || content.startsWith("'")) {
        return 'string';
    }
    
    // 检查是否是二维数组
    if (content.startsWith('[')) {
        // 递归检测内层数组类型
        return detectArrayElementType(content);
    }
    
    // 检查第一个元素
    const firstElement = content.split(',')[0].trim();
    
    if (firstElement.startsWith('"') || firstElement.startsWith("'")) {
        return 'string';
    }
    
    // 检查是否是布尔值
    if (firstElement === 'true' || firstElement === 'false') {
        return 'bool';
    }
    
    // 默认是 int
    return 'int';
}

// 递归转换数组
// isByteType: 如果为 true，表示需要将字符串 "1" 转换为字符 '1'
function convertArrayRecursive(arrayStr: string, elementType: string, depth: number, isByteType: boolean = false): string {
    // 移除首尾空格和括号
    let content = arrayStr.trim();
    if (!content.startsWith('[')) {
        return arrayStr;
    }
    
    // 去掉最外层括号
    content = content.substring(1, content.length - 1).trim();
    
    // 如果内容为空，返回空数组
    if (!content) {
        const typePrefix = '[]'.repeat(depth + 1) + elementType;
        return `${typePrefix}{}`;
    }
    
    // 检查是否是嵌套数组（通过检查第一个字符是否是 [）
    if (content.trim().startsWith('[')) {
        // 多维数组：分割内层数组
        const innerArrays = splitNestedArrays(content);
        const converted = innerArrays.map(arr => {
            // 递归处理内层数组，但只提取花括号内容
            const innerResult = convertArrayRecursive(arr, elementType, depth + 1, isByteType);
            // 提取花括号内的内容（去掉类型前缀）
            const match = innerResult.match(/\{.*\}/);
            if (match) {
                return match[0]; // 返回 {1,2} 这样的格式
            }
            return innerResult;
        });
        
        // 当检测到嵌套数组时，维度应该是 depth + 2
        // depth=0 时检测到嵌套 → 二维数组 [][]
        // depth=1 时检测到嵌套 → 三维数组 [][][]
        const typePrefix = '[]'.repeat(depth + 2) + elementType;
        return `${typePrefix}{${converted.join(',')}}`;
    } else {
        // 一维数组：直接转换
        // depth=0 时是一维数组 []
        const typePrefix = '[]'.repeat(depth + 1) + elementType;
        
        // 如果需要转换为 byte 类型，将字符串 "1" 转换为字符 '1'
        if (isByteType && elementType === 'byte') {
            // 将字符串数组 ["1","0"] 转换为字符数组 {'1','0'}
            const convertedContent = convertStringArrayToByteArray(content);
            return `${typePrefix}{${convertedContent}}`;
        }
        
        return `${typePrefix}{${content}}`;
    }
}

// 将字符串数组转换为字符数组
// 例如：["1","0","1"] -> '1','0','1'
function convertStringArrayToByteArray(content: string): string {
    const elements: string[] = [];
    let current = '';
    let inString = false;
    let stringChar = '';
    
    for (let i = 0; i < content.length; i++) {
        const char = content[i];
        
        // 处理字符串引号
        if ((char === '"' || char === "'") && (i === 0 || content[i - 1] !== '\\')) {
            if (!inString) {
                // 开始字符串
                inString = true;
                stringChar = char;
                current = '';
            } else if (char === stringChar) {
                // 结束字符串
                inString = false;
                // 将字符串内容转换为字符
                if (current.length > 0) {
                    // 取第一个字符，转换为 '1' 格式
                    elements.push(`'${current[0]}'`);
                }
                current = '';
            } else {
                current += char;
            }
            continue;
        }
        
        if (inString) {
            // 在字符串内部，收集字符
            current += char;
        }
    }
    
    // 处理最后一个字符串（如果没有闭合引号）
    if (inString && current.length > 0) {
        elements.push(`'${current[0]}'`);
    }
    
    return elements.join(',');
}

// 分割嵌套数组（处理 [1,2], [3,4] 或 [[1,2]], [[3,4]] 等情况）
function splitNestedArrays(content: string): string[] {
    const arrays: string[] = [];
    let current = '';
    let depth = 0;
    
    for (let i = 0; i < content.length; i++) {
        const char = content[i];
        
        if (char === '[') {
            depth++;
            current += char;
        } else if (char === ']') {
            depth--;
            current += char;
            if (depth === 0) {
                arrays.push(current.trim());
                current = '';
                // 跳过逗号和空格
                i++;
                while (i < content.length && (content[i] === ',' || content[i] === ' ' || content[i] === '\n')) {
                    i++;
                }
                i--; // 回退一位
            }
        } else {
            current += char;
        }
    }
    
    if (current.trim()) {
        arrays.push(current.trim());
    }
    
    return arrays;
}
export function deactivate() {}

