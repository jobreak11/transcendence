import z from "zod";

export const zodQueryLobbyPinId = () =>
  z
    .string()
    .trim()
    .regex(
      /^\d{6}$/,
      'Invalid lobbyPinId. Expected a 6-digit PIN between 000000 and 999999',
    );
