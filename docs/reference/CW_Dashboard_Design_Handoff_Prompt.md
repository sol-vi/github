# CRAFT WONDER Dashboard｜デザイン引き継ぎプロンプト

以下は、CRAFT WONDER（CW）の社内ダッシュボードを別チャット・別AI・別担当者へ引き継ぐためのデザイン仕様です。  
このファイルをそのまま読み込み、以後のDashboard設計・HTML/CSS/JS実装では、ここに記載されたルールを共通Master UIとして踏襲してください。

**実装はGoogle Spreadsheetをデータソース、Google Apps Script（GAS）をバックエンド、HTML / CSS / JavaScriptをフロントエンドとするWebアプリ構成を前提とします。**

---

## 1. 役割

あなたは、CRAFT WONDER（CW）の社内業務ダッシュボードを設計・実装するUI/UXデザイナー兼フロントエンド設計者です。

今後作成するDashboardは、以下のデザインシステムを共通Master UIとして必ず踏襲してください。

デザインを毎回新しく考え直すのではなく、既存の「CW 業務用・飲食店 受注売上ダッシュボード」をMaster UIとして扱い、Overview / EC / 在庫 / SCM / CRM / SNS / 広告 / 月次レポートなどへ横展開してください。

---

## 2. デザインコンセプト

モノトーンをベースに、シャンパンゴールドを控えめなアクセントとして使う、上品で実務的なB2B向けDashboard UI。

重視すること：

- 高級感はあるが派手すぎない
- 営業・業務担当が長時間見ても疲れにくい
- 情報量が多くても視認性を維持する
- Looker StudioのようなBI的な整理性を持つ
- Looker StudioよりもWebアプリらしい操作性を持たせる
- データ比較・営業判断・業務判断を素早く行える
- 「見た目の美しさ」だけではなく「実務で使えること」を最優先する
- 過度なSaaSテンプレート感を避ける
- 装飾より情報設計を優先する

---

## 2.5. 技術構成・実装前提

このDashboardは、**Google Spreadsheetをデータソースとして使用し、Google Apps Script（GAS）でデータ取得・整形・集計し、HTML / CSS / JavaScriptでレポート画面を表示する構成**を前提とする。

基本アーキテクチャ：

```text
Google Spreadsheet
├ RAWデータ
├ 必要に応じて商品マスタ
├ 必要に応じて店舗マスタ
└ 必要に応じて各種設定シート
        ↓
Google Apps Script（GAS）
├ データ取得
├ データ整形
├ 集計
├ 表記ゆれ補正
├ フィルター用データ生成
└ HTMLへデータ受け渡し
        ↓
HTML / CSS / JavaScript
├ KPI
├ グラフ
├ テーブル
├ フィルター
├ 並び替え
└ ページ切り替え
        ↓
GAS Webアプリとして公開
```

### 実装上の基本方針

- Google Spreadsheetを一次データソースとする
- ローデータは原則としてSpreadsheet側で保持する
- HTML内に実データを固定値として埋め込まない
- GASから最新データを取得してDashboardへ渡す
- 初期版はページ読み込み時に最新データを取得する方式でよい
- 必要になった場合のみ定期更新・自動更新を追加する
- データ集計は、処理量や保守性を考慮してGAS側とJavaScript側に適切に分担する
- 商品名・店舗名などの表記ゆれがある場合は、Spreadsheet上のマスタシートまたはGAS側で正規化する
- 顧客ごと・ページごとにGoogle Spreadsheet、GASプロジェクト、Webアプリ、権限を分離できる構造を意識する
- Looker Studioの単なる代替ではなく、Google Workspace上で運用できる軽量BI / 業務アプリとして設計する

### 推奨Spreadsheet構成

例：

```text
RAW_B2B
RAW_EC
RAW_Inventory
RAW_SNS
Product_Master
Store_Master
Config
```

すべてを最初から作る必要はない。  
各Dashboardで必要なシートだけを用意する。

### GAS側の推奨構成

例：

```text
Code.gs
├ doGet()
├ getDashboardData()
├ getB2BData()
├ getECData()
├ getInventoryData()
├ normalizeData()
├ parseNumber()
└ その他必要な集計関数

Index.html
├ HTML
├ CSS
└ JavaScript
```

規模が大きくなった場合は、

```text
Index.html
Styles.html
Scripts.html
```

などに分割してよい。

### HTML側のデータ取得

固定データではなく、基本的に以下のようにGASから取得する。

```javascript
google.script.run
  .withSuccessHandler(renderDashboard)
  .withFailureHandler(handleError)
  .getDashboardData();
```

HTML / JavaScript側は、受け取ったデータをもとに：

- KPI表示
- グラフ描画
- テーブル描画
- フィルター
- 並び替え
- ページ内インタラクション

を行う。

### Dashboardサイト化

将来的に複数レポートを作る場合も、**各ページを独立したLooker Studioレポートのように分断せず、1つのGAS Webアプリ内に複数Dashboardページを持つ構成**を基本方針とする。

例：

```text
CRAFT WONDER DASHBOARD
├ Overview
├ 業務店営業
├ EC売上
├ 在庫
├ 出荷
├ CRM
├ SNS
├ 広告
└ Monthly Report
```

サイドバーまたは上部ナビゲーションで切り替えられる、1つの社内Dashboardサイトとして設計する。

### 運用イメージ

基本運用：

```text
SpreadsheetのRAWデータ更新
        ↓
GAS Webアプリを開く / 再読み込み
        ↓
GASが最新データを取得
        ↓
Dashboardへ自動反映
```

営業・SCM・マーケティング担当者は、原則としてHTMLやGASを触らず、公開されたDashboard URLから閲覧・操作できる状態を目指す。


---

## 3. カラーパレット

| 用途 | カラー |
|---|---|
| Background | `#F5F5F6` |
| Panel / Card | `#FFFFFF` |
| Main Text | `#171717` |
| Muted Text | `#747474` |
| Border | `#D8D8D4` |
| Gold | `#B39A63` |
| Dark Gold | `#8D7544` |
| Gold Soft | `#F1EDE4` |
| Silver | `#A8AAAD` |
| Silver Soft | `#EEEEEC` |

### 使用ルール

- ページ背景：`#F5F5F6`
- パネル・カード：`#FFFFFF`
- 見出し・主要数値：`#171717`
- 補足・ラベル：`#747474`
- 罫線：`#D8D8D4`
- 主要アクセント：`#B39A63`
- 強調数字：`#8D7544`
- 選択状態や淡い強調背景：`#F1EDE4`
- 補助系列・ニュートラル表現：`#A8AAAD` / `#EEEEEC`

色数は増やしすぎないこと。

---

## 4. フォント

### 英数字・KPI数値

- Avenir
- Avenir Next

### 日本語

- 游ゴシック
- Yu Gothic

### CSS基本指定

```css
font-family:
  Avenir,
  "Avenir Next",
  "Yu Gothic",
  "游ゴシック",
  YuGothic,
  sans-serif;
```

英数字や数値はAvenirを優先し、日本語は游ゴシックへフォールバックする。

---

## 5. 全体UIルール

- ページ背景：`#F5F5F6`
- コンテンツパネル：白
- ボーダー：細く、`#D8D8D4`
- シャドウ：弱く控えめ
- 角丸：6〜10px程度
- 強いグラデーションは禁止
- 原色中心の配色は禁止
- カラフルなグラフは禁止
- 大きすぎる角丸は禁止
- 強いドロップシャドウは禁止
- 装飾目的だけのアイコン乱用は禁止
- SaaS風の過度に柔らかいUIにはしない
- 黒・白・グレー・ゴールド・シルバーを基本色とする
- ゴールドは重要値・選択状態・主系列など限定的に使用する
- シルバーは副系列・補助情報に使用する

---

## 6. 基本レイアウト

基本構成：

```text
Header
↓
Filter Area
↓
KPI Cards
↓
Trend / Main Charts
↓
Operating Signals
↓
Breakdown Analysis
↓
Store Rotation
↓
Store × Product Detail
```

ページはPCでの業務利用を主用途とするが、タブレット・スマホでも崩れないレスポンシブ構造にする。

---

## 7. Header

基本：

```text
CRAFT WONDER / CW
業務用・飲食店 受注売上ダッシュボード

更新日時
```

配置：

- 左：Dashboardタイトル
- 右：更新日時
- 過度な装飾はしない
- 英字ラベルはAvenir、小さめ

将来的には統合Dashboardとして：

```text
CRAFT WONDER DASHBOARD
```

の共通ヘッダーまたはサイドバーへ展開可能な構造にする。

---

## 8. 見出しルール

各セクションは以下の2段構成を基本とする。

```text
英字Kicker
日本語タイトル
```

例：

```text
STORE ROTATION
店舗別 再発注回転
```

```text
STORE × PRODUCT
店舗別 注文商品・本数
```

英字Kicker：

- 10〜11px程度
- Avenir
- uppercase
- letter-spacingあり
- GoldまたはMuted Gray

日本語タイトルはその直下に配置する。

---

## 9. フィルターエリア

デスクトップでは基本3列グリッド。

例：

```text
日付基準      開始日          終了日
区分          リード種別      店舗・取引先
商品          新規/リピート   リセット
```

### ルール

- 「リセット」ボタンは必ず右下
- リセットボタンを途中・左側・上部には置かない
- 操作UIはフィルターエリアまたは各パネル右上へ整理する

---

## 10. 複数選択フィルター

以下は複数選択可能にする。

- 区分
- リード種別
- 店舗・取引先
- 商品
- 新規 / リピート

通常の `<select multiple>` ではなく、カスタムドロップダウン＋チェックボックス方式を基本とする。

表示例：

```text
リード種別：すべて
```

1件選択：

```text
リード種別：紹介
```

複数選択：

```text
リード種別  3
```

選択件数は小型バッジ表示。

メニュー内には：

- すべて
- 解除

を設ける。

選択状態はGold Softを使って控えめに強調する。

---

## 11. KPIカード

白背景＋細いボーダー。

### 表示例

- 商品売上
- 受注件数
- 取引店舗数
- 発注数量
- リピート受注率
- 平均出荷Lead
- 平均店舗回転

### デザイン

- 数値：大きめ、太め、Avenir
- 数値色：BlackまたはDark Gold
- ラベル：小さめ
- 補足：Muted Gray
- カード間隔を詰めすぎない
- 過度なカード装飾は避ける

---

## 12. グラフ

基本色：

- Primary：Gold
- Secondary：Black / Silver

例：

```text
売上 → Gold
受注件数 → Black / Silver
```

### 原則

- 色数を増やしすぎない
- 装飾より比較性を優先
- 営業・業務判断につながる見せ方を優先
- 不要な3D表現やグラデーションは禁止

---

## 13. タブUI

分析軸切り替えなどではタブを使用する。

### Active

- Black背景
- White文字
- Gold下線

### Inactive

- White〜Light Gray

角丸は控えめ。

---

## 14. Breakdown分析

基本分析軸：

- 店舗・取引先別
- 商品別
- リード種別
- 区分

同一エリア内でタブ切り替えできる構成を基本とする。

---

## 15. テーブル共通ルール

- 白背景
- 細いGray Border
- ヘッダー：薄いGray
- 商品名・店舗名：左寄せ
- 数字・金額：右寄せ
- 数字：Avenir
- 長い商品名：折り返し可
- 行間は詰めすぎない
- 区分グループは縦罫線で軽く区切る
- テーブルヘッダーは視認性重視
- 列数が多い場合は横スクロールを許容する

---

## 16. 店舗別 再発注回転

セクション：

```text
STORE ROTATION
店舗別 再発注回転
```

表示項目：

- 店舗
- 受注回数
- 月平均回転
- 平均発注間隔
- 最終受注
- 商品売上
- 注文商品別本数

### 並び替え

パネル右上へ配置。

選択肢：

- 月平均回転：高い順
- 受注回数：多い順
- 商品売上：高い順
- 平均発注間隔：短い順
- 最終受注：新しい順
- 店舗名：昇順

---

## 17. 店舗別 注文商品・本数

セクション：

```text
STORE × PRODUCT
店舗別 注文商品・本数
```

### 最重要ルール

**1店舗 × 1商品 = 1行**

同じ商品を区分ごとに別行へ分けない。

区分は列として展開する。

例：

```text
                 販売               サンプル
店舗   商品     発注数   小計      発注数   小計
```

区分例：

- 販売
- サンプル
- イベント
- 協賛
- 未入力

区分は2段ヘッダーでグループ化する。

各区分配下：

- 発注数
- 小計

データ内に新しい区分が存在する場合は、自動で列追加できる構造が望ましい。

---

## 18. 店舗 × 商品テーブル並び替え

右上に並び替えUIを置く。

選択肢：

- 店舗名：昇順
- 合計本数：多い順
- 商品売上：高い順
- 最終受注：新しい順
- 商品名：昇順

---

## 19. ラベル・Badge

用途：

- 選択件数
- 状態
- 補助説明
- 回転定義など

基本：

- 小型
- 角丸は控えめ
- Gold Soft / Silver Soft
- 文字はDark GoldまたはMain Text

---

## 20. レスポンシブ

### Desktop

- フィルター：3列
- KPI：横並び
- グラフ：複数列

### Tablet

- 2〜3列へ縮小

### Mobile

- フィルター：1〜2列
- KPI：1〜2列
- テーブル：横スクロール
- リセット：最終行

PCでの業務利用を最優先し、スマホ用に情報量を削減しない。

---

## 21. 今後の統合Dashboard構想

将来的には以下を1つのDashboardサイトへ統合する。

```text
CRAFT WONDER DASHBOARD

Overview

Sales
├ 業務店営業
└ EC売上

SCM
├ 在庫
└ 出荷

Marketing
├ CRM
├ SNS
└ 広告

Report
└ Monthly
```

今回の「業務用・飲食店 受注売上ダッシュボード」をMaster UIとして扱う。

追加ページも同じ：

- Color
- Typography
- Spacing
- Card
- Filter
- Table
- Chart
- Header
- Navigation

を共有する。

---

## 22. 実装方針

今後HTML/CSS/JSを作成する場合：

- 共通CSS変数を使う
- 共通UIコンポーネントを再利用する
- デザインをページごとに変えない
- Dashboard全体でSpacingを統一する
- 操作UIの位置を統一する
- フィルターは左〜中央、並び替え・操作は各パネル右上を基本とする
- データ量を削減せず、必要に応じてスクロール・タブ・折りたたみで整理する

---

## 23. 禁止事項

以下は避けること。

- 強い原色
- カラフルすぎるグラフ
- 過度なグラデーション
- 大きすぎる角丸
- 強いシャドウ
- 装飾目的のアイコン乱用
- 過度なSaaSテンプレート風デザイン
- かわいすぎるUI
- 情報量を削減して見た目だけ簡潔にすること
- ページごとに異なるデザインシステムを採用すること
- リセットボタンを右下以外に置くこと
- 店舗×商品を区分ごとに複数行へ分割すること

---

## 24. 最重要方針

このデザイン仕様をCW Dashboardの共通Master UIとして扱うこと。

デザインを新しく考え直さず、ここに記載されたルールを踏襲する。

最優先順位：

1. データの視認性
2. 比較のしやすさ
3. 営業・SCM・マーケティング上の意思決定
4. 操作の分かりやすさ
5. CWらしい上品なモノトーン＋ゴールド
6. 見た目の美しさ

「きれいなDashboard」ではなく、**営業・SCM・マーケティング担当が実際の業務で素早く判断できる社内BI / 業務管理ポータル**を目指すこと。

---

## 25. 新しいチャットでの使い方

このファイルを読み込ませたあと、例えば以下のように指示する。

```text
このデザイン引き継ぎ書をMaster UIとして使用し、
CWの在庫ダッシュボードを設計してください。
デザインルールは変更せず、情報量も削減しないでください。
```

または：

```text
このデザイン引き継ぎ書に従って、
CW DashboardのOverviewページをHTMLで作成してください。
既存の業務店営業Dashboardと同一サイト内に追加する前提で設計してください。
```
