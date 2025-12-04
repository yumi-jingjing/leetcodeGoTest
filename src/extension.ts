import * as vscode from 'vscode';
import { TODO_REGEX } from './const';
import {
    findNearestTestFunction,
    parseFunctionSignatureInRange,
    parseTestCasesSeparate,
    countExistingTestCases,
    generateTestCaseCode,
    getUserInputWithFileOption,
    insertTestCaseCode
} from './helps';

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
        const isTodoLine = TODO_REGEX.test(currentLine.text);
        
        // 第一步：获取输入参数（默认使用输入框）
        const inputsText = await getUserInputWithFileOption(
            '请输入所有测试用例的输入参数（每行一个用例）',
            `格式示例：\ns = "10203004", queries = [[0,7],[1,3],[4,6]]\ns = "abc", queries = [[0,1]]\n\n支持格式：\n1. 参数名 = 值, 参数名 = 值\n2. 值1, 值2, ...\n\n提示：如果内容很长，可以取消后选择从文件读取`,
            '是否从文件读取输入参数？',
            '选择输入参数文件'
        );
        if (!inputsText) {
            return;
        }

        // 第二步：获取输出结果（默认使用输入框）
        const outputsText = await getUserInputWithFileOption(
            '请输入所有测试用例的输出（每行一个输出）',
            `格式示例：\n[12340, 4, 9]\n[1, 2]\n\n输出数量应与输入数量一致\n\n提示：如果内容很长，可以取消后选择从文件读取`,
            '是否从文件读取输出结果？',
            '选择输出结果文件'
        );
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
        await insertTestCaseCode(editor, cursorPosition, currentLine, isTodoLine, testCaseCode);

        vscode.window.showInformationMessage(`成功生成 ${testCases.length} 个测试用例`);
    });

    context.subscriptions.push(disposable);
}

export function deactivate() {}
