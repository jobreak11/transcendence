import z from "zod";

export const zodQueryTagId = () =>
  z
    .string()
    .trim()
    .regex(
      /^\d{4}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])_\d{4}$/,
      'Invalid tagId format. Expected YYYYMMDD_0000 to YYYYMMDD_9999',
    );
