import { Module } from "@nestjs/common";
import { InternalAchievementsService } from "./internal-achievements.service.js";
import { InternalAchievementsUserController } from "./internal-achievements-user.controller.js";
import { InternalAchievementsDeveloperController } from "./internal-achievements-developer.controller.js";
import { AchievementsModule } from "../../../modules/achievements/achievements.module.js";
import { UserModule } from "../../../modules/user/user.module.js";

@Module({
    imports: [
        AchievementsModule,
        UserModule
    ],
    controllers: [
        InternalAchievementsUserController,
        InternalAchievementsDeveloperController
    ],
    providers: [
        InternalAchievementsService
    ],
    exports: [

    ]
})
export class InternalAchievementsModule {

}