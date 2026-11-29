import { Injectable, Logger } from "@nestjs/common";
import { Server } from "socket.io";
import { NotificationType, SendNotificationDto } from "./dtos/send-notification.dto.js";
import { room_main_private_user } from "../rooms/user.room.js";
import { event_main_notification_achievement, event_main_notification_general } from "../events/notification.event.js";

@Injectable()
export class NotificationGatewayService {

    private readonly logger = new Logger(NotificationGatewayService.name);
    private server: Server | null = null;

    constructor (

    ) {

    }

    setServer(server: Server) {
        this.server = server;
    }

    sendNotification(userId: string, payload: SendNotificationDto) {

        let eventName: string = event_main_notification_general.to_client();
        
        if (payload.notificationType === NotificationType.ACHIEVEMENT) {
            eventName = event_main_notification_achievement.to_client();
        }

        this.server?.to(room_main_private_user(userId)).emit(
            eventName,
            payload
        )
    }

}