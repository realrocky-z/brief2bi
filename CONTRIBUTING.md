# Contributing / 参与开发

Reproduce a problem with synthetic data. Include the OS, browser, expected output, actual output and SQL grain. Do not submit full projects, keys, customer data or private prompts. 用合成数据复现，附系统、浏览器、预期、实测和 SQL 粒度，不提交私人数据。

## Local checks / 本地检查

Use Python 3.11+ and Node 24. Run at repository root. Runtime users do not need Node.

```sh
node --test work/quagent/tests/*.mjs work/quagent/tests/*.cjs
python -B -m unittest discover -s work/quagent/tests
python -B scripts/check_release.py
python -B package_release.py
```

For browser checks install Chrome and make playwright-core 1.56.1 available to Node (e.g. npm install --no-save --package-lock=false playwright-core@1.56.1). Run python serve.py separately, then:

```sh
node scripts/check_bi.cjs 8773
node scripts/check_rc2.cjs 8773
```

The tests intercept provider requests. They do not establish real model quality. Review both READMEs, update release-files.txt and add a regression test for new behavior. 端到端脚本使用模拟模型响应。修改后同步双语文档、清单与回归用例。打包结果位于 dist，提交前确认无私人文件。

## Release checks / 发布检查

Use `python -B package_release.py --site dist/site` with a new output directory. Publish the generated static directory, not the development tree. The site and release use the same ZIP bytes. After deployment run `node scripts/check_rc2.cjs pages` and compare the SHA-256 of both downloads. The browser tests use an isolated profile and mocked provider traffic.

发布时指定新的静态目录。只发布生成目录，核对站点和 Release 两处下载的哈希。更新版本号时同时更新页面、下载地址、打包脚本、测试与两份 README。
