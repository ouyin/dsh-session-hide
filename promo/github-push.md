# 推送到 GitHub（照着做就行）

这个目录已经是一个 git 仓库（`main` 分支，已做首个提交）。
下面三步把它放到 GitHub 上：

1. 打开 <https://github.com/new>
   - Repository name 填：`dsh-session-hide`
   - 选 Public
   - 其他都不用勾，点 **Create repository**
2. 在 PowerShell 里进入仓库目录，然后执行（把 `<你的GitHub用户名>` 换成你的）：
   ```powershell
   cd E:\GrowthCurve\dsh-plugins\archived-session-cleanup
   git remote add origin https://github.com/<你的GitHub用户名>/dsh-session-hide.git
   git push -u origin main
   ```
   第一次 push 会弹出浏览器登录 GitHub，按提示登录/授权即可。
3. 回到 GitHub 仓库页面刷新，README、截图都会显示出来。

> 仓库已经 `git add` 并提交好了。以后改了文件：
> ```powershell
> git add -A
> git commit -m "更新说明"
> git push
> ```

如果你的 GitHub 用户名和 npm 用户名一样（`ouyin`），地址就是：
`https://github.com/ouyin/dsh-session-hide.git`
