import { main_event_namespace } from "../main-event.namespace";

export namespace NotificationEvent {
    const notification_namespace = `${main_event_namespace}:notification`

    export enum NotificationType {
        GENERAL = "GENERAL",
        ACHIEVEMENT = "ACHIEVEMENT",
    }

    interface generalPayload {
        name: string;
        notificationType: NotificationType;
        description: string | null;
        imageUrl: string | null;
        timestamp: Date;
        optionalData?: any | undefined;
    }

    export namespace general {
        const general_namespace = `${notification_namespace}:general`
        export namespace to_client {
            export const event_name = `${general_namespace}:to_client`
            export interface payload extends generalPayload {
            }
        }
    }

    export namespace achievement {
        const achievement_namespace = `${notification_namespace}:achievement`

        export interface achievementDto {
            id: string;
            name: string;
            description: string | null;
            condition: string | null;
            titleId: string | null;
            trophyId: string | null;
            createdAt: Date;
                trophy: {
                    id: string;
                    name: string;
                    description: string | null;
                    createdAt: Date;
                    imageUrl: string | null;
                } | null;
                title: {
                    id: string;
                    name: string;
                    description: string | null;
                    createdAt: Date;
                } | null;

        }
        export namespace to_client {
            export const event_name = `${achievement_namespace}:to_client`
            export interface payload extends generalPayload {
                optionalData: achievementDto;
            }
        }
    }
}
