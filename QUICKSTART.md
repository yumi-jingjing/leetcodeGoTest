# 快速开始

## 安装和运行

### 1. 安装依赖

```bash
npm install
```

### 2. 编译插件

```bash
npm run compile
```

### 3. 运行插件（调试模式）

1. 按 `F5` 启动调试
2. 会打开一个新的 VSCode 窗口（Extension Development Host）
3. 在新窗口中打开你的 Go 测试文件

### 4. 使用插件

1. 在测试文件中找到 `// TODO: Add test cases.` 注释
2. 右键点击，选择 **"生成 LeetCode 测试用例"**
3. 粘贴测试用例，例如：
   ```
   [1,2,3], 4 => 2
   [4,5,6], 7 => 3
   ```
4. 插件会自动生成测试用例代码

## 打包插件

如果需要打包为 `.vsix` 文件：

```bash
npm install -g vsce
vsce package
```

然后可以通过 `code --install-extension leetcode-go-test-generator-0.0.1.vsix` 安装。

## 开发模式

使用监听模式自动编译：

```bash
npm run watch
```

这样修改代码后会自动重新编译。

