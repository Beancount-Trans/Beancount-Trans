# Beancount-Trans

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.txt)
[![Docker](https://img.shields.io/badge/docker-available-blue.svg)](https://www.docker.com/)
[![Awesome Beancount](https://awesome.re/badge.svg)](https://awesome-beancount.com/#china)

## 一句话说明

**上传账单，自动转换为可审计的 Beancount 复式记账数据，并在几分钟内分析财务报表**。

> 现已被 [Awesome Beancount](https://awesome-beancount.com/#china) 官方资源列表收录，成为服务中国区用户的核心工具。

## 平台演示

解析页不保留上传文件；分类在本地完成，不经大模型，无需担心账单隐私。

![云平台用户演示视频](https://daihaorui.oss-cn-hangzhou.aliyuncs.com/djangoblog/202508191544942.gif)

![解析审核](https://daihaorui.oss-cn-hangzhou.aliyuncs.com/djangoblog/202607011123512.gif)

## 快速开始

### 云平台用户

1. 访问 [Beancount-Trans 平台](https://trans.dhr2333.cn/) 注册并登录。
2. 上传账单进行解析。
3. 查看并分析财务报表。

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 中使用时，在「插件 → 添加插件」安装 `@beancount-trans/dsh`，即可获得账本查询工具、账本分析预设与日记账面板；令牌在面板内粘贴一次即可，详见 [接入 AI 客户端](https://trans.dhr2333.cn/docs/%E6%93%8D%E4%BD%9C%E6%8C%87%E5%8D%97/connect-ai-client)。

快速入门教程：[快速入门 | Beancount-Trans](https://trans.dhr2333.cn/docs/%E6%95%99%E7%A8%8B/quick-start)

### 自托管用户

项目拉取并运行：

```shell
git clone https://github.com/Beancount-Trans/Beancount-Trans.git
cd Beancount-Trans
git submodule update --init Beancount-Trans-Backend
git clone https://huggingface.co/google-bert/bert-base-chinese ./Beancount-Trans-Backend/pretrained_models/bert-base-chinese
cp .env.example .env
docker compose up -d
```

通过 <http://localhost:38001/> 进行平台访问

> 默认用户 `admin` 默认密码 `123456`

详情查看 [自托管](https://trans.dhr2333.cn/docs/developer/self-host) 操作指南

## 问题反馈与支持

- 报告问题（注意如果要上传账单请抹除隐私信息）：[GitHub Issues](https://github.com/Beancount-Trans/Beancount-Trans/issues)
- 讨论：[GitHub Discussions](https://github.com/Beancount-Trans/Beancount-Trans/discussions)

## 许可证

本项目为 open-core 结构，各仓库许可证如下：

| 仓库 | 许可证 |
| :--- | :--- |
| Beancount-Trans（本仓，聚合与部署） | MIT |
| Beancount-Trans-Backend（核心） | AGPL-3.0-or-later |
| Beancount-Trans-Frontend | AGPL-3.0-or-later |
| Beancount-Trans-Mobile（财见） | Apache-2.0 + 商标保留 |
| Beancount-Trans-Contracts | Apache-2.0 |
| Beancount-Trans-Docs | CC BY 4.0 |
| Beancount-Trans-Assets | MIT |
| Beancount-Trans-Cloud | 专有 |

解析核心、账本与写盘、只读 API/MCP、自托管部署永久开源；托管运维、配额与计费、Agent 记忆与决策档案属于商业层，位于 Cloud 仓库。
