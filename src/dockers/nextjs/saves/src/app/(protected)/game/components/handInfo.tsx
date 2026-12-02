// import { React } from "react";

import { useTranslations } from "next-intl";
import type { SyntheticEvent } from "react";

const HandInfo = ({ handleHandInfo } : { handleHandInfo: () => void }) => {
    const t = useTranslations("game");
    const handleChartLoad = (event: SyntheticEvent<HTMLObjectElement>) => {
        const svgDocument = event.currentTarget.contentDocument;
        const title = svgDocument?.getElementById("tspan171");
        const highCardLabel = svgDocument?.getElementById("tspan172");
        if (!title || !highCardLabel) {
            console.error("The hand-ranking chart is missing translatable labels.");
            return;
        }

        title.textContent = t("handRankingTitle");
        highCardLabel.textContent = t("handInfoHighCard");
    };

    return <div className="fixed inset-0 z-5000 flex backdrop-filter backdrop-brightness-75 backdrop-blur-md
    items-center justify-center" 
    onClick={handleHandInfo}>
        <div className="flex w-full h-full items-center justify-center">
            <object
      data={`/img/HandInfo/hand_ranking.svg`}
      type="image/svg+xml"
      aria-label={t("handRankingChart")}
      onLoad={handleChartLoad}
      className="h-full object-contain"
    />
        </div>
    </div>;
};

export default HandInfo;