import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/site/SiteFooter";
import { CONTACT_EMAIL } from "@/lib/contact";
import {
  LEGAL_POLICY_UPDATED_AT,
  LEGAL_POLICY_VERSION,
} from "@/lib/legal-policy";
import Icon from "@/components/ui/Icon";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "版權、隱私與使用條款",
  description:
    "車車遊樂園官方網站的智慧財產權、隱私資料治理、兒少保護、第三方服務與使用條款。",
  alternates: { canonical: "/legal" },
};

export default function LegalPage() {
  return (
    <>
      <main className={styles.main}>
        <Link href="/" className={styles.back}>
          <Icon name="arrow-left" size={16} className="icon-lead" />回故事屋
        </Link>

        <h1 className={styles.title}>版權、隱私與使用條款</h1>
        <p className={styles.updated}>
          最後更新：{LEGAL_POLICY_UPDATED_AT} · 政策版本：{LEGAL_POLICY_VERSION}
        </p>
        <aside className={styles.summary} aria-label="三句話重點">
          <h2 className={styles.summaryTitle}>先看這三句</h2>
          <ol className={styles.summaryList}>
            <li>這個網站沒有廣告，也不用追蹤來認識你和孩子。</li>
            <li>
              如果網站出錯，我們只會收到匿名的錯誤回報，用來把問題修好，不會記下孩子的名字。
            </li>
            <li>
              故事、圖和聲音是原創內容。歡迎家人一起聽、分享這個網站的連結；想另外使用，請看下面的授權說明。
            </li>
          </ol>
        </aside>
        <nav className={styles.toc} aria-label="本頁章節">
          <a href="#copyright">智慧財產權</a>
          <a href="#takedown">侵權通知</a>
          <a href="#privacy">隱私說明</a>
          <a href="#guestbook">公開留言牆</a>
          <a href="#children">兒少與家長</a>
          <a href="#contact">聯絡</a>
        </nav>

        <p className={styles.notice}>
          本頁是網站政策摘要，不取代個別法律意見；如適用法域有強制規定，依該等規定辦理。
        </p>

        <section className={styles.section} id="nature">
          <h2 className={styles.heading}>網站性質</h2>
          <p className={styles.text}>
            本網站為 Bonbon &amp; 馬米親子 Podcast
            《車車遊樂園》的「看圖聽故事」官方輔助網站，提供節目介紹、插圖翻頁與語音播放體驗，並導流至各收聽平台與社群帳號。
          </p>
        </section>

        <section className={styles.section} id="copyright">
          <h2 className={styles.heading}>智慧財產權與節目內容</h2>
          <ul className={styles.list}>
            <li>
              節目音檔、插圖、封面、吉祥物、原創角色（如鈴鈴清潔車、恐龍車多多、亮亮警車等）、標題與相關文案，其著作權與商標權屬
              <strong> Bonbon &amp; 馬米</strong> 或原權利人所有（除非頁面另有標示）。
            </li>
            <li>
              「<strong>車車遊樂園</strong>」與「<strong>看圖聽故事</strong>」為 Bonbon &amp;
              馬米之品牌名稱，以未註冊商標（™）主張權利；未經書面同意不得使用於相同或近似之節目、商品或服務。
            </li>
            <li>
              <strong>未經權利人書面同意，禁止</strong>以本網站或儲存庫內之節目素材進行再製、公開傳輸、散布、販售，或暗示官方代言之商業用途。
            </li>
            <li>
              網站的<strong>程式碼</strong>以 MIT 授權公開；節目的聲音、插圖、字幕與文案
              <strong>不在</strong>
              這份授權裡。即使取得程式碼，也<strong>不</strong>
              表示可以再用節目內容。
            </li>
          </ul>
        </section>

        <section className={styles.section} id="permission">
          <h2 className={styles.heading}>可接受的分享方式</h2>
          <ul className={styles.list}>
            <li>
              家庭可在本站或官方收聽平台進行個人、非商業的收聽與共讀；分享本站連結、官方分享按鈕或短摘錄評論時，請保留「車車遊樂園」與原始頁面連結。
            </li>
            <li>
              不得下載、抓取、批量複製、重新上傳、改作、出售、訓練資料集收錄或以任何方式讓第三方誤認為獲得官方授權；不得移除著作權、商標或來源標示。
            </li>
            <li>
              搜尋引擎或自動工具若要摘錄本站內容，只能做必要的短摘錄並附上來源，不得收進訓練用的資料集。自動化擷取以本頁與本站公開的擷取規則為準。
            </li>
          </ul>
        </section>

        <section className={styles.section} id="takedown">
          <h2 className={styles.heading}>侵權通知與處理</h2>
          <p className={styles.text}>
            如果您是權利人或經授權的代理人，認為本站頁面、音檔、圖片、字幕或文案侵害權利，請寄信至{" "}
            <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("侵權通知｜車車遊樂園")}`}>
              {CONTACT_EMAIL}
            </a>
            ，主旨請寫「侵權通知｜車車遊樂園」，並提供以下資料：
          </p>
          <ol className={styles.list}>
            <li>您的姓名、聯絡方式，以及權利人身分或代理資格。</li>
            <li>被主張侵權作品的名稱、權利證明或可供核對的原始連結。</li>
            <li>本站疑似侵權內容的完整 URL、檔案或頁面位置，以及具體侵權說明。</li>
            <li>您確認通知內容真實、完整，並願意配合必要查證的聲明。</li>
          </ol>
          <p className={styles.text}>
            我們會記錄案件、核對權利與來源；在查證期間，得暫停相關頁面或素材的公開提供。若您不是權利人，請勿提交他人的個人資料或偽造權利聲明。
          </p>
        </section>

        <section className={styles.section} id="submissions">
          <h2 className={styles.heading}>許願、建議與投稿內容</h2>
          <ul className={styles.list}>
            <li>
              樂園地圖的許願與故事建議僅供節目製作、需求統計與開幕通知；<strong>不會</strong>直接公開，也不保證採用、回覆或提供報酬。這與站內「留言」牆不同，見下方「公開留言牆」。
            </li>
            <li>
              請只提交您有權提供的文字，勿貼上孩子姓名、電話、地址、學校、照片、聲音或其他可識別資料，也勿貼上第三方受著作權保護的完整作品。
            </li>
            <li>
              若未來希望公開使用某則投稿或將其改編為節目，我們會另行取得必要的授權或同意；單純送出許願不代表本站取得公開發表的完整授權。
            </li>
          </ul>
        </section>

        <section className={styles.section} id="subtitles">
          <h2 className={styles.heading}>字幕與故事文案</h2>
          <p className={styles.text}>
            播放器上的即時字幕（或故事摘要）可能由本機轉錄或依節目大綱整理，<strong>非</strong>
            保證與實際語音逐字一致，僅供親子共讀輔助。
          </p>
        </section>

        <section className={styles.section} id="illustrations">
          <h2 className={styles.heading}>插圖與繪圖工具</h2>
          <p className={styles.text}>
            有些故事插圖是營運團隊用繪圖工具輔助做出來的。每一張都會先由人看過，確認適合孩子之後，才放到網站上。還沒看過、或決定不採用的圖，不會出現在網站上。
          </p>
          <p className={styles.text}>
            遊戲裡的圖也一樣。多多壽司屋是恐龍車多多的小遊戲，封面、角色貼紙、店面和食材都先經過人工挑選與修改，確認後才放上網站。沒有採用的圖，以及製作時用的提示文字，都不會公開。
          </p>
        </section>

        <section className={styles.section} id="age">
          <h2 className={styles.heading}>建議年齡</h2>
          <p className={styles.text}>
            各集若顯示「建議年齡」，只供家長參考，不構成教育、醫療或發展評估。請依孩子的狀況，自行判斷是否適合收聽。
          </p>
        </section>

        <section className={styles.section} id="trademarks">
          <h2 className={styles.heading}>第三方商標與連結</h2>
          <ul className={styles.list}>
            <li>
              Apple Podcasts、Spotify、YouTube、Instagram、Threads、Facebook
              的名稱與畫面上的標誌，使用各公司公開提供的官方標誌，並依照他們的規範，以原本的顏色與比例呈現。Spotify 在淺色底用官方綠色標誌；深色底不是純黑時，改用官方白色標誌。這些標誌只是用來帶您前往官方頁面，不代表本站與上述公司有合作或代言。
            </li>
            <li>
              KKBOX 這個名稱是 KKBOX 的商標。站上的字樣參考公開看得到的 KKBOX 字標，淺色用青黑色、深色用白色。這不是向 KKBOX 取得的正式識別套件，也不代表合作。
            </li>
            <li>
              「以 LINE 分享」只使用 LINE 這個名稱與本站自繪的分享圖示，沒有使用 LINE 官方標誌。
            </li>
            <li>
              電子郵件圖示是本站的通用信封符號，不是第三方商標。
            </li>
            <li>
              點選連結將離開本網站；第三方服務之條款、隱私政策與內容由該平台負責。
            </li>
            <li>
              本站提供 RSS 訂閱，方便在收聽軟體裡接收節目更新。完整的收聽方式，仍以各平台與權利人的公告為準。
            </li>
          </ul>
        </section>

        <section className={styles.section} id="fonts">
          <h2 className={styles.heading}>字型授權</h2>
          <ul className={styles.list}>
            <li>
              中文內文使用{" "}
              <a href="https://github.com/justfont/open-huninn-font">
                jf-open 粉圓（huninn）
              </a>
              ，授權是 SIL Open Font License 1.1。授權全文在粉圓的公開頁面。
            </li>
            <li>
              中文標題使用{" "}
              <a href="https://github.com/ButTaiwan/gensen-font">源泉圓體</a>
              （TW Bold），授權是 SIL Open Font License 1.1。授權全文在源泉圓體的公開頁面。
            </li>
            <li>
              英文字母與數字使用{" "}
              <a href="https://fonts.google.com/specimen/Fredoka">Fredoka</a>、
              <a href="https://fonts.google.com/specimen/Gochi+Hand">Gochi Hand</a>
              ，授權是 SIL Open Font License 1.1。字型檔放在本站，閱讀頁面時不會再向 Google 下載。授權全文在上述公開頁面。
            </li>
            <li>
              分享圖使用{" "}
              <a href="https://fonts.google.com/noto/specimen/Noto+Sans+TC">Noto Sans TC</a>
              ，授權同樣是 SIL Open Font License 1.1。授權全文在 Noto Sans TC 的公開頁面。
            </li>
          </ul>
        </section>

        <section className={styles.section} id="guestbook">
          <h2 className={styles.heading}>公開留言牆</h2>
          <ul className={styles.list}>
            <li>
              選單底部的「留言」連到站內留言牆。送出前須由家長或監護人勾選確認代為填寫。審核通過後，<strong>暱稱與正文可能公開</strong>；信箱不會公開。
            </li>
            <li>
              請勿在暱稱或正文留下孩子的真名、學校、班級、電話、地址或其他可識別資料。我們可能拒絕、隱藏或刪除含有疑似個資或不適宜內容的留言。
            </li>
            <li>
              送出留言即授權本站在審核後於本網站公開顯示該則暱稱與正文，並用於節目製作參考與匿名則數統計。不保證採用為故事、回覆每一則，或提供報酬。
            </li>
            <li>
              製作端可隱藏（仍保留統計）或刪除（不再保留原文）任何留言。家長可用原先留下的信箱來信要求撤回。
            </li>
          </ul>
        </section>

        <section className={styles.section} id="privacy">
          <h2 className={styles.heading}>資料收集與隱私</h2>
          <ul className={styles.list}>
            <li>
              網站可能在瀏覽器的本機儲存裡記住收藏、繼續播放進度、遊戲最佳分數、完播紀錄與平台連結點擊次數。這些資料<strong>只留在您的裝置上</strong>；本站無登入功能，不建立使用者帳號。
            </li>
            <li>
              <strong>許願／開幕通知表單</strong>：若您使用樂園地圖的許願表單，本站會收集您填寫的
              Email 或暱稱、許願留言內容，儲存於本站資料庫。這些資料<strong>僅用於</strong>
              園區開幕通知與需求統計，<strong>不</strong>與第三方分享、
              <strong>不</strong>用於行銷。表單須由<strong>家長或照顧者</strong>
              填寫並勾選同意後才會送出；未勾選同意者不予收件。
            </li>
            <li>
              <strong>新集 Email 名單</strong>：若您使用訂閱表單，本站會先將 Email 暫存為待確認狀態，並寄出一次性確認連結，<strong>只用來驗證信箱</strong>。完成點擊後才會加入名單。確認連結 24 小時後失效。目前尚未寄發新集上線通知或電子報；開通後才會使用這份名單。未確認的資料不會用來寄信。
            </li>
            <li>
              <strong>電子報訂閱</strong>：目前還沒開放。開放後，您填寫的 Email、訂閱時間與來源（標示為本站電子報）會存進 Notion 的訂閱名單，<strong>只用於</strong>寄送電子報。
            </li>
            <li>
              <strong>公開留言牆</strong>：若您使用站內「留言」頁（<Link href="/feedback">/feedback</Link>），本站會收集暱稱、信箱與留言正文。送出前須由家長或監護人勾選確認代為填寫。信箱<strong>只供</strong>節目製作聯絡、去重與防濫用，<strong>不會</strong>顯示在公開頁面。暱稱與正文須經人工審核後才可能公開；未核准、已隱藏或已刪除的內容不會出現在留言牆。信箱<strong>不做</strong>訂閱確認信驗證。請不要在暱稱或正文留下孩子的真實姓名、學校或聯絡方式。
            </li>
            <li>
              <strong>保留與刪除</strong>：許願資料保留至通知目的完成（對應園區上線後 90
              天內刪除）。公開留言牆的已核准留言會保留至您要求刪除或我們依審核政策撤下；已刪除列不再保留原文。Email 名單（新集通知與電子報）在您訂閱期間保留，您退訂或來信要求後 30 天內刪除；沒有完成信箱確認的，也會在 30 天內刪除。家長可隨時來信{" "}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>{" "}
              要求查詢、更正或刪除所提供的資料，我們將於收到請求後 30 天內處理。
            </li>
            <li>
              <strong>IP 位址</strong>：送出表單時，本站僅將您的 IP
              位址暫時用於防濫用之速率限制，本站應用程式不將 IP 或瀏覽器 user-agent 寫入內容資料庫；託管服務的基礎設施紀錄則依其政策管理。計算次數時，IP 位址（留言與訂閱表單另加 Email）會先轉成一串代碼，再存到 Upstash；存的是代碼與次數，不是原本的 IP 或 Email，最長 24 小時自動刪除。
            </li>
            <li>
              <strong>親子地圖</strong>：只看景點清單時，不會連到地圖服務。打開地圖後，您的瀏覽器會直接向{" "}
              <a href="https://openfreemap.org/privacy/">OpenFreeMap</a>
              下載地圖，對方會收到您的 IP 位址、瀏覽器資訊與正在看的地圖範圍，也會知道您是從本站連過去；伺服器在德國與芬蘭，連線會經過 Cloudflare。按「我附近」並允許定位時，您的位置只在這台裝置上用來排序與移動地圖，本站<strong>不</strong>收集也<strong>不</strong>儲存；但地圖會移到您附近，所以 OpenFreeMap 收到的地圖範圍會是您附近的區域。
            </li>
            <li>
              為了解官網導流成效，本站使用{" "}
              <a href="https://vercel.com/docs/analytics">
                Vercel Web Analytics
              </a>
              收集<strong>匿名</strong>的頁面瀏覽與自訂事件（例如「點了哪個收聽平台」「聽完了哪一集」「隔了幾天回來」——只記集數編號與天數區間）。我們<strong>不</strong>
              收集孩子姓名、年齡或其他可識別個人身分的欄位；亦不在播放器內嵌入第三方廣告追蹤。
            </li>
            <li>本站使用 Google Analytics 統計流量。</li>
            <li>
              <strong>錯誤回報</strong>：為了找出並修正網站問題（例如播放器載不出來、遊戲當掉），網站出錯時會把錯誤資訊送到{" "}
              <a href="https://sentry.io/">Sentry</a>
              （Functional Software, Inc.，資料存放於美國）。送出的只有：錯誤訊息與出錯的程式位置、出錯的頁面路徑（不含網址參數）、出錯前的幾個操作紀錄（點了哪個元件、載入了哪個網址，網址同樣不含參數）、瀏覽器與作業系統版本、時間；Sentry 會依連線推估大略所在城市（只到城市層級，IP 位址本身不儲存）；伺服器另送少量效能統計（約一成的請求，只記頁面路徑與耗時）。
              <strong>不</strong>送：姓名、Email（送出前會遮蔽）、cookie、表單或留言內容、網址參數、本機儲存的收藏與進度；Sentry 端已設定<strong>不儲存 IP 位址</strong>。這些資料只用於修正問題，不用於廣告或行銷，也不用來辨識個人。
            </li>
            <li>
              點選收聽平台等外連將離開本站，各平台依其隱私政策處理資料。家長可透過瀏覽器清除網站資料，刪除留在這台裝置上的偏好紀錄。
            </li>
            <li>
              製作團隊只能在自己正在使用的那一台裝置上，查看<strong>這台裝置</strong>
              的本機互動摘要，僅供內部檢查，不是全站的統計報表。
            </li>
            <li>
              <strong>同意留痕</strong>：每次表單送出會以伺服器時間記錄家長同意的政策版本，僅用於證明告知版本與資料治理；不會因此建立使用者帳號或跨裝置識別。
            </li>
          </ul>
        </section>

        <section className={styles.section} id="providers">
          <h2 className={styles.heading}>第三方服務與資料處理者</h2>
          <ul className={styles.list}>
            <li>
              網站託管、網站分析與部署可能使用 Vercel；匿名頁面瀏覽與事件依 Vercel Web Analytics 服務處理。
            </li>
            <li>網站流量統計可能使用 Google Analytics。</li>
            <li>
              錯誤回報使用 Sentry（Functional Software, Inc.，美國），只接收上方「錯誤回報」所列的資料，並依其政策與資料處理條款處理。
            </li>
            <li>
              若環境設定啟用許願或訂閱功能，資料庫可能使用 Neon Postgres；新集通知確認信可能使用 Resend。它們只接收完成該功能所必要的資料，並依各自政策與合約處理。
            </li>
            <li>
              表單的防濫用次數計算使用 Upstash，只接收上方「IP 位址」所列的代碼與次數。電子報開放訂閱後，名單存放於 Notion。
            </li>
            <li>
              親子地圖的底圖由 OpenFreeMap（Hyperknot Software Kft.，匈牙利）提供。依該公司的隱私政策，一般連線紀錄不含 IP 位址，錯誤紀錄可能含 IP 位址，7 天後刪除；處理攻擊或濫用時最長保留 30 天。
            </li>
            <li>
              Apple Podcasts、Spotify、KKBOX、YouTube、LINE、Instagram、Threads、Facebook 等外部平台由其自身控制資料處理；本站不替其隱私政策或內容負責。
            </li>
          </ul>
        </section>

        <section className={styles.section} id="children">
          <h2 className={styles.heading}>兒少與家長使用</h2>
          <ul className={styles.list}>
            <li>
              本站提供親子共讀內容，但不建立兒童帳號、不要求孩子直接提供個人資料，也不在播放器中放置個人化廣告追蹤。
            </li>
            <li>
              許願與 Email 訂閱須由家長或照顧者勾選同意後才收件。公開留言牆須由家長或監護人勾選確認後才送出；審核通過後，暱稱與正文可能公開。請避免留下孩子的真實姓名、學校或聯絡方式。
            </li>
            <li>
              若家長發現孩子的資料被提交，或希望查詢、更正、刪除相關資料，請寄信至{" "}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>；我們會核對必要資訊後處理請求。
            </li>
          </ul>
        </section>

        <section className={styles.section} id="security">
          <h2 className={styles.heading}>安全與政策變更</h2>
          <p className={styles.text}>
            本站採取資料最小化、速率限制、一次性確認連結、伺服器端輸入驗證與安全標頭等措施；任何網路傳輸都不能保證絕對安全。若資料用途、第三方服務或保存期間變更，我們會更新本頁版本與日期；重大變更會在相關表單入口提醒重新閱讀。
          </p>
        </section>

        <section className={styles.section} id="disclaimer">
          <h2 className={styles.heading}>網站免責</h2>
          <p className={styles.text}>
            本網站與其程式碼依現狀（as is）提供，不提供任何明示或默示之保證。因使用或無法使用本網站所生之任何直接、間接或衍生損害，在法律允許範圍內，營運者與開發貢獻者不負賠償責任。節目摘要、字幕與建議年齡僅供親子共讀參考，不構成教育、醫療、發展或其他專業意見。營運者保留隨時調整內容、連結、功能與本聲明之權利。
          </p>
        </section>

        <section className={styles.section} id="contact">
          <h2 className={styles.heading}>聯絡</h2>
          <p className={styles.text}>
            若您為權利人，認為本網站內容有侵權或需更正之處；或您為家長，欲查詢、更正或刪除您提供的資料，請來信{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            ，並在主旨註明「版權／隱私請求」。我們會在合理期間內回覆；如需驗證身分，只會要求處理該請求所必要的資訊。
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
