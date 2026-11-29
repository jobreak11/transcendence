import { Logger } from "@nestjs/common";
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { NotificationGatewayService } from "./notification-gateway.service.js";

@WebSocketGateway({
  transports: ['websocket'],
  namespace: '/',
  cors: {
    origin: [
    `https://${process.env.TRANSCENDENCE_DOMAIN_NAME ?? "localhost"}`,
    `https://${process.env.TRANSCENDENCE_DOMAIN_NAME ?? "localhost"}:${process.env.NGINX_BIND_PORT ?? "4333"}`,
    ]
  }
})
export class NotificationGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {

    private readonly logger = new Logger(NotificationGateway.name);

    @WebSocketServer()
    server: Server;

    constructor (
        private readonly notificationGatewayService: NotificationGatewayService
    ) {

    }

    afterInit(server: Server) {
        this.notificationGatewayService.setServer(server);
    }
    handleConnection(client: Socket) {
    }
    handleDisconnect(client: Socket) {
    }

}