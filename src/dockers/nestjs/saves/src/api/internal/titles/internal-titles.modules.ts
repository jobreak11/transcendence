import { Module } from "@nestjs/common";
import { InternalTitlesController } from "./internal-titles.controller.js";
import { TitlesModule } from "../../../modules/titles/titles.module.js";
import { UserModule } from "../../../modules/user/user.module.js";

@Module({
  controllers: [
    InternalTitlesController
  ],
  imports: [
    TitlesModule,
    UserModule
  ]
})
export class InternalTitlesModule {

}