"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

const contactEmail = "transcend888@42.com";
const locales = {
  "en": "English",
  "th": "ไทย",
  "zh-Hans": "简体中文"
} as const;
type Locale = keyof typeof locales;

const languages = Object.keys(locales) as Locale[];
const fonts = {
  en: "inherit",
  th: '"Noto Sans Thai", Tahoma, sans-serif',
  "zh-Hans": '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
} as const;

const policyIds = ["privacy", "terms"] as const;

const copy = {
  "en": {
    "title": "Privacy & Terms",
    "home": "Back to home",
    "contents": "On this page",
    "backToTop": "Back to top",
    "information": "Information",
    "purpose": "Why we use it",
    "back": "back",
    "table": [
      [
        "Account information, such as your email address, account ID, and player tag",
        "To create your account, sign you in, and identify your account across the service."
      ],
      [
        "Profile information you choose to provide, such as your display name, avatar, pronouns, and signature",
        "To display and personalize your player profile."
      ],
      [
        "Gameplay information, such as match results, statistics, ranks, titles, and trophies",
        "To operate the game, show your history and progress, and display results in supported game modes."
      ],
      [
        "Social activity, such as friend requests and accepted connections",
        "To deliver requests, record your response, and display your friends list."
      ],
      
    ],
    "policies": {
      "privacy": {
        "title": "Privacy Policy",
        "intro": "Transcend 888 is a free online poker game developed as an educational project. This Privacy Policy explains how we handle personal information when you use the website, create an account, or play the game.",
        "sections": [
          {
            "heading": "Information we collect and why",
            "paragraphs": [
              "Account information is needed for features that require sign-in. Profile details such as an avatar, pronouns, or a signature are optional. If you sign in through a third-party provider, we receive your email address. The provider handles its own sign-in process under its privacy policy.",
              "Where applicable, we process information to provide the features you request, to pursue legitimate interests such as securing the service where permitted, and to comply with legal obligations. Where we rely on consent, you can withdraw it by contacting us."
            ]
          },
          {
            "heading": "What other players can see",
            "paragraphs": [
              "Other players can look up your profile by player tag. Your profile can display your tag, display name, avatar, pronouns, signature, and active title. Depending on the feature, other players may also see your participation in a game, game results, or rankings. Friend requests are visible to the accounts involved.",
              "Please choose profile information you are comfortable sharing with other players. Avoid including private contact details or confidential information in your display name, avatar, or signature."
            ]
          },
          {
            "heading": "Cookies and browser storage",
            "paragraphs": [
              "We use session cookies to keep you signed in and support account security. The app may also store preferences, such as your selected language, in your browser. Clearing cookies or browser storage can sign you out or reset your preferences."
            ]
          },
          {
            "heading": "Who receives your information",
            "paragraphs": [
              "Project team members may access information when needed to operate or support the service. We may share information with providers that help us run it. We may also disclose information when required by law."
            ]
          },
          {
            "heading": "Your choices and rights",
            "paragraphs": [
              "You can edit supported profile fields in Settings. You can also contact us to request account closure or, where applicable, to access or correct your data, request deletion, restrict or object to processing, receive a portable copy, or withdraw consent. We may ask you to verify your identity before acting on a request. You may also complain to the relevant data protection authority."
            ]
          },
          {
            "heading": "Contact and changes",
            "paragraphs": [
              "For privacy questions or requests, contact transcend888@42.com.",
              "We’ll post updates to this policy here and revise the effective date. We’ll provide any additional notice required by applicable law."
            ]
          }
        ]
      },
      "terms": {
        "title": "Terms of Service",
        "intro": "These Terms govern your use of Transcend 888, a free online poker game operated by Transcend888 as an educational project. By creating an account or playing, you agree to these Terms.",
        "sections": [
          {
            "heading": "Eligibility and accounts",
            "paragraphs": [
              "You must meet the minimum age of 18, be able to agree to these Terms under applicable law, and use the service only where permitted. Keep your sign-in details secure and let us know if you suspect someone else has accessed your account. Provide accurate account information and respect other players’ privacy."
            ]
          },
          {
            "heading": "Free play and virtual items",
            "paragraphs": [
              "Transcend 888 uses virtual chips for gameplay. The service does not accept deposits, entry fees, or real-money wagers, and it does not offer cash payouts or prizes of monetary value. Virtual chips, ranks, titles, and trophies have no cash value and cannot be purchased, sold, or redeemed for money or items of value. Do not organize side bets or use matches to settle payments outside the service."
            ]
          },
          {
            "heading": "Fair play and community conduct",
            "paragraphs": [
              "When using Transcend 888, you agree to play fairly and respect other users. You must not cheat, collude, use unauthorized bots, manipulate rankings or tournament results, or exploit bugs for an advantage. You must not harass, threaten, impersonate, spam, or disclose another person’s private information without permission. Do not access another account without authorization or interfere with the service.",
              "Use only display names, avatars, signatures, and other content you have the right to share. You retain any rights you have in that content and give us permission to store and display it as needed to operate the service. Tell us at transcend888@42.com if you encounter a bug or want to report misconduct."
            ]
          },
          {
            "heading": "Moderation and account closure",
            "paragraphs": [
              "We may remove content, adjust results affected by cheating or technical errors, or restrict or suspend accounts for rule violations or security concerns. If you believe a decision was made in error, contact transcend888@42.com. You can also contact us to request account closure. The Privacy Policy explains how we handle information after closure."
            ]
          },
          {
            "heading": "Service availability and legal rights",
            "paragraphs": [
              "As an educational project, Transcend 888 may change, experience interruptions, or be discontinued. Features, rankings, and game records may be affected by maintenance, bugs, or changes to the service. Nothing in these Terms limits rights or remedies that cannot be limited under applicable law."
            ]
          },
          {
            "heading": "Changes and contact",
            "paragraphs": [
              "We’ll post updated Terms here and indicate when they take effect. We’ll notify users or ask them to accept changes where required by applicable law. For questions about these Terms or the game, contact transcend888@42.com."
            ]
          }
        ]
      }
    }
  },
  "th": {
    "title": "ความเป็นส่วนตัวและข้อกำหนด",
    "home": "กลับหน้าแรก",
    "contents": "สารบัญ",
    "backToTop": "กลับขึ้นด้านบน",
    "information": "ข้อมูล",
    "purpose": "วัตถุประสงค์ในการใช้ข้อมูล",
    "back": "กลับ",
    "table": [
      [
        "ข้อมูลบัญชี เช่น อีเมล รหัสบัญชี และแท็กผู้เล่น",
        "เพื่อสร้างบัญชี ให้คุณเข้าสู่ระบบ และระบุบัญชีของคุณเมื่อใช้บริการ"
      ],
      [
        "ข้อมูลโปรไฟล์ที่คุณเลือกให้ เช่น ชื่อที่แสดง รูปโปรไฟล์ สรรพนาม และข้อความลายเซ็น",
        "เพื่อแสดงและปรับแต่งโปรไฟล์ผู้เล่นของคุณ"
      ],
      [
        "ข้อมูลการเล่น เช่น ผลการแข่งขัน สถิติ อันดับ ฉายา และถ้วยรางวัล",
        "เพื่อให้บริการเกม แสดงประวัติและความคืบหน้าของคุณ และแสดงผลการแข่งขันในโหมดที่รองรับ"
      ],
      [
        "กิจกรรมระหว่างผู้เล่น เช่น คำขอเป็นเพื่อนและการเป็นเพื่อนหลังตอบรับคำขอ",
        "เพื่อส่งคำขอ บันทึกการตอบกลับ และแสดงรายชื่อเพื่อนของคุณ"
      ]
    ],
    "policies": {
      "privacy": {
        "title": "นโยบายความเป็นส่วนตัว",
        "intro": "Transcend 888 เป็นเกมโป๊กเกอร์ออนไลน์ที่เล่นได้ฟรีและพัฒนาขึ้นเป็นโครงการเพื่อการศึกษา นโยบายความเป็นส่วนตัวฉบับนี้อธิบายว่าเราจัดการข้อมูลส่วนบุคคลของคุณอย่างไรเมื่อคุณใช้เว็บไซต์ สร้างบัญชี หรือเล่นเกม",
        "sections": [
          {
            "heading": "ข้อมูลที่เราเก็บและเหตุผลที่ใช้",
            "paragraphs": [
              "เราจำเป็นต้องใช้ข้อมูลบัญชีสำหรับฟีเจอร์ที่ต้องเข้าสู่ระบบ คุณสามารถเลือกได้ว่าจะระบุข้อมูลโปรไฟล์ เช่น รูปโปรไฟล์ สรรพนาม หรือข้อความลายเซ็นหรือไม่ หากคุณเข้าสู่ระบบผ่านผู้ให้บริการภายนอก เราจะได้รับที่อยู่อีเมลของคุณ ผู้ให้บริการดังกล่าวดำเนินการเข้าสู่ระบบตามนโยบายความเป็นส่วนตัวของตนเอง",
              "ในกรณีที่เกี่ยวข้อง เราประมวลผลข้อมูลเพื่อให้คุณใช้ฟีเจอร์ที่ร้องขอ เพื่อประโยชน์โดยชอบด้วยกฎหมาย เช่น การรักษาความปลอดภัยของบริการ ในขอบเขตที่กฎหมายอนุญาต และเพื่อปฏิบัติตามหน้าที่ตามกฎหมาย หากเราอาศัยความยินยอมในการประมวลผล คุณสามารถถอนความยินยอมได้โดยติดต่อเรา"
            ]
          },
          {
            "heading": "ข้อมูลที่ผู้เล่นคนอื่นมองเห็นได้",
            "paragraphs": [
              "ผู้เล่นคนอื่นสามารถค้นหาโปรไฟล์ของคุณด้วยแท็กผู้เล่น โปรไฟล์อาจแสดงแท็ก ชื่อที่แสดง รูปโปรไฟล์ สรรพนาม ข้อความลายเซ็น และฉายาที่ใช้อยู่ ทั้งนี้ ผู้เล่นคนอื่นอาจเห็นข้อมูลการเข้าร่วมเกม ผลการแข่งขัน หรืออันดับของคุณ ขึ้นอยู่กับฟีเจอร์ที่ใช้ เฉพาะบัญชีที่เกี่ยวข้องเท่านั้นที่มองเห็นคำขอเป็นเพื่อน",
              "โปรดเลือกข้อมูลโปรไฟล์ที่คุณยินดีให้ผู้เล่นคนอื่นเห็น และหลีกเลี่ยงการใส่ข้อมูลติดต่อส่วนตัวหรือข้อมูลที่เป็นความลับในชื่อที่แสดง รูปโปรไฟล์ หรือข้อความลายเซ็นของคุณ"
            ]
          },
          {
            "heading": "คุกกี้และการจัดเก็บข้อมูลในเบราว์เซอร์",
            "paragraphs": [
              "เราใช้คุกกี้เซสชันเพื่อให้คุณอยู่ในสถานะเข้าสู่ระบบและช่วยรักษาความปลอดภัยของบัญชี แอปอาจบันทึกการตั้งค่า เช่น ภาษาที่คุณเลือก ไว้ในเบราว์เซอร์ของคุณ การลบคุกกี้หรือข้อมูลที่เก็บไว้ในเบราว์เซอร์อาจทำให้คุณออกจากระบบหรือทำให้การตั้งค่ากลับเป็นค่าเริ่มต้น"
            ]
          },
          {
            "heading": "ผู้ที่อาจได้รับข้อมูลของคุณ",
            "paragraphs": [
              "สมาชิกทีมโครงการอาจเข้าถึงข้อมูลเมื่อจำเป็นต่อการดำเนินงานหรือสนับสนุนบริการ เราอาจแบ่งปันข้อมูลกับผู้ให้บริการที่ช่วยเราในการดำเนินงาน และอาจเปิดเผยข้อมูลเมื่อกฎหมายกำหนด"
            ]
          },
          {
            "heading": "ทางเลือกและสิทธิของคุณ",
            "paragraphs": [
              "คุณสามารถแก้ไขข้อมูลโปรไฟล์ในช่องที่รองรับได้ในหน้าการตั้งค่า คุณยังสามารถติดต่อเราเพื่อขอปิดบัญชี หรือในกรณีที่ใช้สิทธิได้ ขอเข้าถึงหรือแก้ไขข้อมูล ขอให้ลบข้อมูล ขอให้จำกัดการประมวลผลหรือคัดค้านการประมวลผล ขอรับสำเนาข้อมูลในรูปแบบที่โอนย้ายได้ หรือถอนความยินยอม เราอาจขอให้คุณยืนยันตัวตนก่อนดำเนินการตามคำขอ และคุณสามารถร้องเรียนต่อหน่วยงานคุ้มครองข้อมูลส่วนบุคคลที่เกี่ยวข้องได้"
            ]
          },
          {
            "heading": "การติดต่อและการเปลี่ยนแปลงนโยบาย",
            "paragraphs": [
              "หากมีคำถามหรือต้องการส่งคำขอเกี่ยวกับความเป็นส่วนตัว โปรดติดต่อ transcend888@42.com",
              "เราจะเผยแพร่นโยบายฉบับปรับปรุงในหน้านี้และปรับวันที่มีผลใช้บังคับ รวมถึงแจ้งให้ทราบเพิ่มเติมตามที่กฎหมายที่ใช้บังคับกำหนด"
            ]
          }
        ]
      },
      "terms": {
        "title": "ข้อกำหนดการให้บริการ",
        "intro": "ข้อกำหนดฉบับนี้ใช้กับการใช้ Transcend 888 ซึ่งเป็นเกมโป๊กเกอร์ออนไลน์ที่เล่นได้ฟรีและดำเนินการโดย Transcend888 ในฐานะโครงการเพื่อการศึกษา เมื่อคุณสร้างบัญชีหรือเล่นเกม ถือว่าคุณยอมรับข้อกำหนดฉบับนี้",
        "sections": [
          {
            "heading": "คุณสมบัติผู้ใช้และบัญชี",
            "paragraphs": [
              "คุณต้องมีอายุอย่างน้อย 18 ปี สามารถตกลงยอมรับข้อกำหนดนี้ได้ตามกฎหมายที่ใช้บังคับ และใช้บริการเฉพาะในพื้นที่ที่กฎหมายอนุญาต โปรดเก็บข้อมูลเข้าสู่ระบบให้ปลอดภัยและแจ้งเราหากสงสัยว่าผู้อื่นเข้าถึงบัญชีของคุณ ให้ข้อมูลบัญชีที่ถูกต้องและเคารพความเป็นส่วนตัวของผู้เล่นคนอื่น"
            ]
          },
          {
            "heading": "การเล่นฟรีและไอเทมเสมือนจริง",
            "paragraphs": [
              "Transcend 888 ใช้ชิปเสมือนในการเล่น บริการนี้ไม่รับเงินฝาก ค่าสมัครเข้าเล่น หรือการเดิมพันด้วยเงินจริง และไม่มีการจ่ายเงินสดหรือมอบรางวัลที่มีมูลค่าเป็นตัวเงิน ชิปเสมือน อันดับ ฉายา และถ้วยรางวัลไม่มีมูลค่าเป็นเงินสด และไม่สามารถซื้อ ขาย หรือแลกเป็นเงินหรือสิ่งของที่มีมูลค่าได้ ห้ามจัดการเดิมพันกันเองหรือใช้ผลการแข่งขันเพื่อชำระเงินกันนอกบริการ"
            ]
          },
          {
            "heading": "การเล่นอย่างยุติธรรมและการปฏิบัติต่อผู้เล่นคนอื่น",
            "paragraphs": [
              "เมื่อใช้ Transcend 888 คุณตกลงที่จะเล่นอย่างยุติธรรมและเคารพผู้ใช้คนอื่น ห้ามโกง สมรู้ร่วมคิด ใช้บอตที่ไม่ได้รับอนุญาต บิดเบือนอันดับหรือผลทัวร์นาเมนต์ หรือใช้ข้อผิดพลาดของระบบเพื่อให้ได้เปรียบ ห้ามคุกคาม ข่มขู่ แอบอ้างเป็นผู้อื่น ส่งสแปม หรือเปิดเผยข้อมูลส่วนตัวของผู้อื่นโดยไม่ได้รับอนุญาต ห้ามเข้าถึงบัญชีของผู้อื่นโดยไม่ได้รับอนุญาตหรือรบกวนการทำงานของบริการ",
              "ใช้เฉพาะชื่อที่แสดง รูปโปรไฟล์ ข้อความลายเซ็น และเนื้อหาอื่นที่คุณมีสิทธิเผยแพร่ คุณยังคงมีสิทธิในเนื้อหาดังกล่าวตามที่คุณมีอยู่ และอนุญาตให้เราจัดเก็บและแสดงเนื้อหาตามความจำเป็นเพื่อให้บริการ หากพบข้อผิดพลาดหรือต้องการรายงานพฤติกรรมที่ไม่เหมาะสม โปรดแจ้งเราที่ transcend888@42.com"
            ]
          },
          {
            "heading": "การดูแลชุมชนและการปิดบัญชี",
            "paragraphs": [
              "เราอาจลบเนื้อหา แก้ไขผลการแข่งขันที่ได้รับผลกระทบจากการโกงหรือข้อผิดพลาดทางเทคนิค หรือจำกัดการใช้งานหรือระงับบัญชีเมื่อมีการละเมิดกติกาหรือมีข้อกังวลด้านความปลอดภัย หากคุณคิดว่าการตัดสินใจของเราไม่ถูกต้อง โปรดติดต่อ transcend888@42.com คุณยังสามารถติดต่อเราเพื่อขอปิดบัญชีได้ นโยบายความเป็นส่วนตัวอธิบายว่าเราจัดการข้อมูลของคุณอย่างไรหลังจากปิดบัญชี"
            ]
          },
          {
            "heading": "ความพร้อมใช้งานของบริการและสิทธิตามกฎหมาย",
            "paragraphs": [
              "เนื่องจาก Transcend 888 เป็นโครงการเพื่อการศึกษา บริการอาจเปลี่ยนแปลง หยุดชะงัก หรือยุติลงได้ การบำรุงรักษา ข้อผิดพลาด หรือการเปลี่ยนแปลงบริการอาจส่งผลต่อฟีเจอร์ อันดับ และประวัติการเล่น ข้อกำหนดฉบับนี้ไม่จำกัดสิทธิหรือการเยียวยาที่กฎหมายที่ใช้บังคับไม่อนุญาตให้จำกัด"
            ]
          },
          {
            "heading": "การเปลี่ยนแปลงข้อกำหนดและการติดต่อ",
            "paragraphs": [
              "เราจะเผยแพร่ข้อกำหนดฉบับปรับปรุงในหน้านี้และระบุวันที่มีผลใช้บังคับ เราจะแจ้งให้ผู้ใช้ทราบหรือขอให้ผู้ใช้ยอมรับการเปลี่ยนแปลงเมื่อกฎหมายที่ใช้บังคับกำหนด หากมีคำถามเกี่ยวกับข้อกำหนดหรือเกม โปรดติดต่อ transcend888@42.com"
            ]
          }
        ]
      }
    }
  },
  "zh-Hans": {
    "title": "隐私政策与服务条款",
    "home": "返回首页",
    "contents": "本页目录",
    "backToTop": "返回顶部",
    "information": "信息",
    "purpose": "使用目的",
    "back": "返回",
    "table": [
      [
        "账号信息，例如电子邮箱地址、账号 ID 和玩家标签",
        "用于创建账号、协助你登录，以及在服务中识别你的账号。"
      ],
      [
        "你选择提供的个人资料，例如显示名称、头像、人称代词和个性签名",
        "用于展示和个性化你的玩家资料。"
      ],
      [
        "游戏数据，例如对局结果、统计数据、排名、称号和奖杯",
        "用于运行游戏、展示你的对局记录和进度，并在支持的游戏模式中显示结果。"
      ],
      [
        "社交活动，例如好友请求和已建立的好友关系",
        "用于发送请求、记录你的回应并显示你的好友列表。"
      ]
    ],
    "policies": {
      "privacy": {
        "title": "隐私政策",
        "intro": "Transcend 888 是一款作为教学项目开发的免费在线扑克游戏。本隐私政策说明你使用网站、创建账号或玩游戏时，我们如何处理你的个人信息。",
        "sections": [
          {
            "heading": "我们收集哪些信息及其用途",
            "paragraphs": [
              "使用需要登录的功能时，我们需要使用你的账号信息。头像、人称代词和个性签名等个人资料由你自行决定是否提供。如果你通过第三方服务提供商登录，我们会收到你的电子邮箱地址。该提供商按照自己的隐私政策处理登录流程。",
              "在适用的情况下，我们会处理信息，以提供你请求使用的功能，在法律允许的范围内维护服务安全等合法利益，以及履行法定义务。如果我们基于你的同意处理信息，你可以联系我们撤回同意。"
            ]
          },
          {
            "heading": "其他玩家可以看到哪些信息",
            "paragraphs": [
              "其他玩家可以通过玩家标签查找你的个人资料。你的资料可能显示玩家标签、显示名称、头像、人称代词、个性签名和当前使用的称号。根据具体功能，其他玩家也可能看到你的参赛情况、对局结果或排名。好友请求仅相关账号可见。",
              "请选择你愿意与其他玩家分享的个人资料。请避免在显示名称、头像或个性签名中包含私人联系方式或保密信息。"
            ]
          },
          {
            "heading": "Cookie 和浏览器存储",
            "paragraphs": [
              "我们使用会话 Cookie 维持你的登录状态并保护账号安全。应用也可能在浏览器中保存你的偏好设置，例如你选择的语言。清除 Cookie 或浏览器存储数据可能会使你退出登录或重置偏好设置。"
            ]
          },
          {
            "heading": "谁可能收到你的信息",
            "paragraphs": [
              "项目团队成员可能在运营服务或提供支持所需的情况下访问相关信息。我们可能会与协助运营本服务的服务提供商共享信息，也可能在法律要求时披露信息。"
            ]
          },
          {
            "heading": "你的选择和权利",
            "paragraphs": [
              "你可以在“设置”中编辑支持修改的个人资料字段。你也可以联系我们申请关闭账号，或在适用的情况下请求访问、更正或删除你的数据、限制或反对处理、获取可移植的数据副本，或撤回同意。在处理请求前，我们可能会要求你验证身份。你也可以向相关数据保护主管机构投诉。"
            ]
          },
          {
            "heading": "联系方式和政策变更",
            "paragraphs": [
              "如果你有隐私问题或想提交相关请求，请联系 transcend888@42.com。",
              "我们会在此页面发布更新后的政策并调整生效日期。我们会按照适用法律的要求提供额外通知。"
            ]
          }
        ]
      },
      "terms": {
        "title": "服务条款",
        "intro": "本条款适用于你对 Transcend 888 的使用。Transcend 888 是一款由 Transcend888 作为教学项目运营的免费在线扑克游戏。创建账号或玩游戏即表示你同意本条款。",
        "sections": [
          {
            "heading": "使用资格和账号",
            "paragraphs": [
              "你必须年满 18 周岁，能够依据适用法律同意本条款，并仅在法律允许的地区使用本服务。请妥善保管登录信息。如果怀疑他人访问了你的账号，请通知我们。请提供准确的账号信息，并尊重其他玩家的隐私。"
            ]
          },
          {
            "heading": "免费游玩和虚拟物品",
            "paragraphs": [
              "Transcend 888 在游戏中使用虚拟筹码。本服务不接受充值、参赛费或任何真实货币投注，也不提供现金支付或具有货币价值的奖品。虚拟筹码、排名、称号和奖杯没有现金价值，不得买卖，也不得兑换成金钱或有价值的物品。请勿私下组织打赌，也不得利用对局在服务以外进行付款或结算。"
            ]
          },
          {
            "heading": "公平游戏和社区行为",
            "paragraphs": [
              "使用 Transcend 888 时，你同意公平游戏并尊重其他用户。不得作弊、串通、使用未经授权的机器人、操纵排名或锦标赛结果，也不得利用漏洞获取优势。不得骚扰、威胁、冒充他人、发送垃圾信息，或未经许可披露他人的私人信息。不得擅自访问他人账号或干扰本服务。",
              "请仅使用你有权分享的显示名称、头像、个性签名及其他内容。你保留对这些内容享有的权利，并允许我们为运营本服务而在必要范围内存储和展示这些内容。如发现漏洞或希望举报不当行为，请通过 transcend888@42.com 告知我们。"
            ]
          },
          {
            "heading": "社区管理和账号关闭",
            "paragraphs": [
              "如遇违规或安全问题，我们可能会删除内容、调整因作弊或技术错误而受到影响的对局结果，或限制、暂停账号的使用。如果你认为我们的决定有误，请联系 transcend888@42.com。你也可以联系我们申请关闭账号。隐私政策说明了账号关闭后我们如何处理你的信息。"
            ]
          },
          {
            "heading": "服务可用性和法定权利",
            "paragraphs": [
              "作为教学项目，Transcend 888 可能发生变更、暂时中断或终止。维护、故障或服务变更可能影响功能、排名和游戏记录。本条款中的任何内容均不限制适用法律规定不得限制的权利或救济。"
            ]
          },
          {
            "heading": "条款变更和联系方式",
            "paragraphs": [
              "我们会在此页面发布更新后的条款并注明生效日期。如果适用法律有要求，我们会通知用户或请用户接受变更。如对本条款或游戏有任何疑问，请联系 transcend888@42.com。"
            ]
          }
        ]
      }
    }
  }
};

const focusClass = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-400";

function paragraphContent(paragraph: string) {
  const [before, after] = paragraph.split(contactEmail);
  if (after === undefined) return paragraph;

  return (
    <>
      {before}
      <a
        href={`mailto:${contactEmail}`}
        className={`break-words font-medium text-red-300 underline underline-offset-4 ${focusClass}`}
      >
        {contactEmail}
      </a>
      {after}
    </>
  );
}

export default function LegalPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-neutral-950" />}>
      <PolicyLanding />
    </Suspense>
  );
}

function PolicyLanding() {
  const lang = useSearchParams().get("lang");
  const locale = languages.find((language) => language === lang) ?? "en";
  const content = copy[locale];

  function changeLanguage(option: Locale) {
    const url = new URL(window.location.href);
    url.searchParams.set("lang", option);
    window.history.replaceState(null, "", url);
  }

  useEffect(() => {
    // The page content can mount after the browser first handles a deep link.
    const sectionId = window.location.hash.slice(1);
    if (/^(privacy|terms)(-[1-6])?$/.test(sectionId)) {
      document.getElementById(sectionId)?.scrollIntoView();
    }
  }, []);

  return (
    <main lang={locale} className="min-h-screen bg-neutral-950 text-white">
      <div id="top" className="relative isolate border-b border-white/10 bg-[radial-gradient(ellipse_at_top,_#450a0a_0%,_#171717_50%,_#0a0a0a_85%)]">
        <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8 sm:py-7">
          <Link href="/about" className={`rounded text-base font-bold tracking-tight text-white hover:text-red-200 sm:text-lg ${focusClass}`}>
            <span aria-hidden="true" className="mr-2 text-red-300">←</span>
            <span className="sr-only">{content.home}. </span>{content.back}
          </Link>
        </header>

        <div className="mx-auto flex max-w-4xl flex-col items-center px-5 pb-20 pt-14 text-center sm:px-8 sm:pb-28 sm:pt-20">
          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl">{content.title}</h1>
          <fieldset className="mt-5 flex flex-wrap justify-center gap-2">
            <legend className="sr-only">Language / ภาษา / 语言</legend>
            {languages.map((option) => (
              <label
                key={option}
                lang={option}
                style={{ fontFamily: fonts[option] }}
                className="cursor-pointer"
              >
                <input
                  type="radio"
                  name="policy-language"
                  value={option}
                  checked={locale === option}
                  onChange={() => changeLanguage(option)}
                  className="peer sr-only"
                />
                <span className="inline-flex rounded-full border border-neutral-600 px-4 py-2 text-sm font-medium leading-6 text-neutral-300 transition-colors hover:border-neutral-300 peer-checked:border-white peer-checked:bg-white peer-checked:text-black peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400">
                  {locales[option]}
                </span>
              </label>
            ))}
          </fieldset>
          <nav aria-label={content.title} className="mt-8 flex flex-wrap justify-center gap-3">
            {policyIds.map((policyId) => (
              <a
                key={policyId}
                href={`#${policyId}`}
                className={`inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold text-white ${focusClass} ${policyId === "privacy" ? "border-transparent bg-red-700 hover:bg-red-600" : "border-neutral-700 bg-neutral-900 hover:bg-neutral-800"}`}
              >
                {content.policies[policyId].title}
                <span aria-hidden="true">↓</span>
              </a>
            ))}
          </nav>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 sm:px-8 sm:py-16 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label={content.contents} className="self-start rounded-2xl border border-neutral-800 bg-neutral-900 p-5">
          <p className="text-sm font-semibold text-white">{content.contents}</p>
          {policyIds.map((policyId) => (
            <div key={policyId} className="mt-4">
              <a href={`#${policyId}`} className={`rounded text-sm font-semibold text-white hover:underline ${focusClass}`}>
                {content.policies[policyId].title}
              </a>
              <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-neutral-300 marker:text-neutral-400">
                {content.policies[policyId].sections.map(({ heading }, index) => (
                  <li key={heading} className="pl-1">
                    <a href={`#${policyId}-${index + 1}`} className={`block rounded py-1 hover:text-white hover:underline ${focusClass}`}>
                      {heading}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </nav>

        <div className="grid min-w-0 gap-6">
          {policyIds.map((policyId) => {
            const policy = content.policies[policyId];

            return (
              <article
                key={policyId}
                id={policyId}
                aria-labelledby={`${policyId}-title`}
                tabIndex={-1}
                className="min-w-0 scroll-mt-6 rounded-2xl border border-neutral-800 bg-neutral-900 p-5 sm:p-9"
              >
                <h2 id={`${policyId}-title`} className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {policy.title}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-neutral-300">{policy.intro}</p>
                <div className="mt-6">
                  {policy.sections.map(({ heading, paragraphs }, index) => (
                    <section
                      key={heading}
                      aria-labelledby={`${policyId}-${index + 1}`}
                      className="border-t border-neutral-800 py-6 last:pb-0"
                    >
                      <h3 id={`${policyId}-${index + 1}`} className="scroll-mt-6 text-xl font-semibold">
                        {index + 1}. {heading}
                      </h3>
                      {policyId === "privacy" && index === 0 && (
                        <div className="mt-4 overflow-hidden rounded-xl border border-neutral-700">
                          <table aria-labelledby="privacy-1" className="w-full table-fixed text-sm leading-relaxed">
                            <thead className="bg-neutral-800">
                              <tr>
                                <th scope="col" className="w-[44%] break-words p-3 text-start align-top sm:p-4">{content.information}</th>
                                <th scope="col" className="break-words p-3 text-start align-top sm:p-4">{content.purpose}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-700">
                              {content.table.map(([information, purpose]) => (
                                <tr key={information}>
                                  <th scope="row" className="break-words p-3 text-start align-top font-medium sm:p-4">{information}</th>
                                  <td className="break-words p-3 align-top text-neutral-300 sm:p-4">{purpose}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {paragraphs.map((paragraph) => (
                        <p key={paragraph} className="mt-3 text-base leading-relaxed text-neutral-300">
                          {paragraphContent(paragraph)}
                        </p>
                      ))}
                    </section>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <footer className="mx-auto flex max-w-6xl justify-end border-t border-neutral-800 px-5 py-7 text-sm text-neutral-300 sm:px-8">
        <a href="#top" className={`rounded underline-offset-4 hover:text-white hover:underline ${focusClass}`}>
          {content.backToTop} <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </main>
  );
}
