import { Module } from "@nestjs/common";
import { NotificationGateway } from "./notification.gateway.js";
import { NotificationGatewayService } from "./notification-gateway.service.js";

@Module({

    providers: [NotificationGateway, NotificationGatewayService],
    exports: [NotificationGatewayService]
})
export class NotificationGatewayModule {

}