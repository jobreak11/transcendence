import { event_main_namespace } from "./main.event.js";

function event_main_notification_namespace() {
  return `${event_main_namespace()}:notification`
}

export const event_main_notification_general = {
    to_client() {
        return `${event_main_notification_namespace()}:general:to_client`

    }
}

export const event_main_notification_achievement = {
    to_client() {
        return `${event_main_notification_namespace()}:achievement:to_client`
    }
}