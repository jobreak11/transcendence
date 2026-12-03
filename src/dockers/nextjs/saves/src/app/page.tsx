'use client'

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import logo3D from "../assets/logo3D.svg";


const aboutCopy = {
  en: {
    label: "English",
    title: "About Us",
    intro:
      "Transcend 888 is an online poker game you can play in your browser. It was created as part of the transcendence project at 42. The project is non-commercial and will always be free to play.",
    gameplay:
      "Play a quick hand with friends and try your luck, or sign in to track your progress and show off your poker skills. Play from anywhere, with no coins, chips, or payments required.",
  },
  th: {
    label: "ไทย",
    title: "เกี่ยวกับเรา",
    intro:
      "Transcend 888 คือเกมโป๊กเกอร์ออนไลน์ที่เล่นผ่านเว็บเบราว์เซอร์ พัฒนาขึ้นเป็นส่วนหนึ่งของโปรเจกต์ transcendence ของ 42 เกมนี้จัดทำขึ้นโดยไม่มีวัตถุประสงค์เชิงพาณิชย์ และจะเปิดให้เล่นฟรีตลอดไป",
    gameplay:
      "เล่นโป๊กเกอร์ได้จากทุกที่ จะชวนเพื่อนมาลองเสี่ยงดวงกันสักตา หรือเข้าสู่ระบบเพื่อบันทึกความคืบหน้าและโชว์ฝีมือให้คนอื่นเห็นก็ได้ สนุกกับโป๊กเกอร์ได้โดยไม่ต้องใช้เหรียญหรือชิป และไม่ต้องจ่ายเงิน",
  },
  "zh-Hans": {
    label: "简体中文",
    title: "关于我们",
    intro:
      "Transcend 888 是一款可以在浏览器中游玩的在线扑克游戏，作为 42 学校的 transcendence 项目开发。本项目不以营利为目的，将永久免费开放。",
    gameplay:
      "随时随地来一局扑克。你可以和朋友轻松玩几把，试试手气，也可以登录账号，记录游戏进度，秀出你的牌技。无需金币或筹码，也无需付费。",
  },
} as const;

type AboutLanguage = keyof typeof aboutCopy;

const aboutLanguages: AboutLanguage[] = ["en", "th", "zh-Hans"];

function AboutSection() {
  const [language, setLanguage] = useState<AboutLanguage>("en");
  const copy = aboutCopy[language];
 

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="flex min-h-screen w-full flex-col items-center justify-center px-6 py-16 text-center bg-black"
    >
      <div className="flex w-full max-w-xl flex-col items-center gap-6">
        <Reveal>
          <h1
            id="about-title"
            lang={language}
            className="text-4xl font-bold text-white"
          >
            {copy.title}
          </h1>
        </Reveal>
        <fieldset className="flex flex-wrap justify-center gap-2">
          <legend className="sr-only">
            Language / ภาษา / 语言
          </legend>

          {aboutLanguages.map((option) => (
            <label key={option} lang={option} className="cursor-pointer">
              <input
                type="radio"
                name="about-language"
                value={option}
                checked={language === option}
                onChange={() => setLanguage(option)}
                className="peer sr-only"
              />
              <span className="inline-flex rounded-full border border-neutral-600 px-4 py-2 text-sm text-neutral-300 transition-colors hover:border-neutral-300 peer-checked:border-white peer-checked:bg-white peer-checked:text-black peer-focus-visible:ring-2 peer-focus-visible:ring-sky-400">
                {aboutCopy[option].label}
              </span>
            </label>
          ))}
        </fieldset>

        <div lang={language} className="flex flex-col gap-8">
          <Reveal delay={150}>
            <h3 className="text-xl leading-relaxed text-neutral-300">
              {copy.intro}
            </h3>
          </Reveal>

          <Reveal delay={450}>
            <h3 className="text-xl leading-relaxed text-neutral-300">
              {copy.gameplay}
            </h3>
            <br></br>
            <Link
              href="/about"
              className="rounded-lg border-transparent bg-red-600 px-2.5 py-2 text-center font-bold text-white no-underline text-sm
              "
            >
              Learn More
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out transform ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
      }`}
    >
      {children}
    </div>
  );
}

export default function Page() {
  return (
    <div>
    <main className="min-h-screen w-full flex flex-col items-center justify-center bg-black">
      <div className="flex flex-col items-center gap-6 w-full bg-linear-to-b from-transparent from-20% via-green-900 via-50% to-transparent to-80%">
        
        {/* <div className="w-[30vw] h-[30vw] relative flex items-center justify-center"> */}
        <div className="w-[30vw] max-w-[400px] h-[30vw] max-h-[400px] relative flex items-center justify-center">

          <div className="w-full h-full flex flex-col items-center justify-center gap-1">
            <Image loading="eager" src={logo3D} alt="Transcend 888 Logo"></Image>
          </div>
        </div>

        <h1 className="goldheader">
          Transcend 888
        </h1>

        <div className="flex flex-col gap-3 w-28 mt-2">
          <Link
            href="/lobby"
            className="rounded-lg border-transparent bg-red-600 px-2.5 py-2 text-center font-bold text-white no-underline"
          >
            Play
          </Link>
          <Link
            href="/auth/signin"
            className="rounded-lg border-transparent bg-red-600 px-2.5 py-2 text-center font-bold text-white no-underline"
          >Login</Link>
        </div>
      </div>
      <a href="#about" 
          className="absolute bottom-6 flex flex-col items-center text-neutral-400 hover:text-white transition-colors gap-1 text-xs cursor-pointer">
      </a>
    </main>
    <AboutSection />
     
    {/* <section id="about" className="min-h-screen w-full flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="max-w-xl w-full flex flex-col items-center gap-6">
          <Reveal>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              About Us
            </h2>
          </Reveal>

          <Reveal delay={150}>
            <p className="text-neutral-300 text-sm sm:text-base leading-relaxed">
              Transcend 888 is an online web poker game, created as part of 42 project, transcendence. 
              This project is non-commercialized and will always be free of charge.
            </p>
          </Reveal>
          <Reveal delay={450}>
            <p className="text-neutral-300 text-sm sm:text-base leading-relaxed">
              Here, you can play the well-known poker card game anywhere. Having short fun testing your luck with your 
              friends, or login with an account that tracks your progress to show the world how good you are, we all 
              have it covered. With no coins, chips, nor payment, you can enjoy poker to its fullest.
            </p>
          </Reveal>

          <Reveal delay={600}>
            <Link
              href="/about"
              className="rounded-lg border-transparent bg-red-600 px-2.5 py-2 text-center font-bold text-white no-underline"
            >
              Learn More
            </Link>
          </Reveal>

        </div>
      </section> */}
    
    </div>
  )
}



// 'use client'

// import { useEffect, useRef, useState } from "react";
// import { signOut } from "../../lib/auth";
// import Link from "next/link";
// import Image from "next/image";
// import { useMainSocket } from "./_context/useMainSocket";

// function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
//   const [isVisible, setIsVisible] = useState(false);
//   const ref = useRef<HTMLDivElement>(null);

//   useEffect(() => {
//     const observer = new IntersectionObserver(
//       ([entry]) => {
//         if (entry.isIntersecting) {
//           setIsVisible(true);
//           observer.disconnect();
//         }
//       },
//       { threshold: 0.2 }
//     );

//     if (ref.current) observer.observe(ref.current);
//     return () => observer.disconnect();
//   }, []);

//   return (
//     <div
//       ref={ref}
//       style={{ transitionDelay: `${delay}ms` }}
//       className={`transition-all duration-700 ease-out transform ${
//         isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
//       }`}
//     >
//       {children}
//     </div>
//   );
// }

// export default function Page() {
//   return (
//     <div>
//     <main className="min-h-screen w-full flex flex-col items-center justify-center bg-linear-to-b from-transparent via-green-900 via-55% to-transparent px-4">
//       <div className="flex flex-col items-center gap-6 max-w-sm w-full">
        
//         <div className="w-56 h-56 relative flex items-center justify-center">
//           {/* <Image 
//             src="/logo3D.svg" 
//             alt="Transcend 888 Logo" 
//             fill 
//             className="object-contain" 
//             priority 
//           />  */}
         
//           <div className="w-full h-full border-2 border-dashed border-neutral-700 rounded-2xl flex flex-col items-center justify-center text-neutral-500 text-sm gap-1">
//             <span className="font-semibold">Logo</span>
//           </div>
//         </div>

//         <h1 className="font-mono text-3xl sm:text-4xl tracking-wide text-transparent bg-clip-text bg-linear-to-b from-[#fce085] via-[#d4af37] to-[#997312] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
//           Transcend 888
//         </h1>

//         <div className="flex flex-col gap-3 w-28 mt-2">
//           <Link
//             href="/lobby"
//             className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-1.5 rounded-md text-center text-base shadow-md transition-colors cursor-pointer"
//           >
//             Play
//           </Link>
//           <Link
//             href="/auth/signin"
//             className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-1.5 rounded-md text-center text-base shadow-md transition-colors cursor-pointer"
//           >Login</Link>
//           {/* <form action={signOut}>
//           <button 
//             type="submit"
//             className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-1.5 rounded-md text-center text-base shadow-md transition-colors cursor-pointer"
//           >Sign Out</button>
//           </form> */}
//         </div>
//       </div>
//       <a href="#about" 
//           className="absolute bottom-6 flex flex-col items-center text-neutral-400 hover:text-white transition-colors gap-1 text-xs cursor-pointer">
//       </a>
//     </main>
//     <section id="about" className="min-h-screen w-full flex flex-col items-center justify-center bg-neutral-950 px-6 py-16 text-center">
//         <div className="max-w-xl w-full flex flex-col items-center gap-6">
          
//           <Reveal>
//             <h2 className="text-2xl sm:text-3xl font-bold text-white">
//               About Us
//             </h2>
//           </Reveal>

//           <Reveal delay={150}>
//             <p className="text-neutral-300 text-sm sm:text-base leading-relaxed">
//               Transcend 888 is an online web poker game, created as part of 42 project, transcendence. 
//               This project is non-commercialized and will always be free of charge.
//             </p>
//           </Reveal>
//           <Reveal delay={450}>
//             <p className="text-neutral-300 text-sm sm:text-base leading-relaxed">
//               Here, you can play the well-known poker card game anywhere. Having short fun testing your luck with your 
//               friends, or login with an account that tracks your progress to show the world how good you are, we all 
//               have it covered. With no coins, chips, nor payment, you can enjoy poker to its fullest.
//             </p>
//           </Reveal>

//           <Reveal delay={600}>
//             <Link
//               href="/about"
//               className="bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-2 rounded-md text-base shadow-md transition-colors mt-2"
//             >
//               Learn More
//             </Link>
//           </Reveal>

//         </div>
//       </section>
    
//     </div>
//   )
// }

