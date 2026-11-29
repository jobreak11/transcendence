
// can add more motification type here
export enum NotificationType {
    GENERAL = "GENERAL",
    ACHIEVEMENT = "ACHIEVEMENT",
}

export class SendNotificationDto {

    name: string;

    notificationType: NotificationType;

    description: string | null;

    imageUrl: string | null;

    timestamp: Date;

    optionalData?: any | undefined;
}