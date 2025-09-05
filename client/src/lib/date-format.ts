// client/src/lib/date-format.ts
import { format, isToday, isYesterday } from "date-fns";

/**
 * Formats a date into a user-friendly timestamp string like "Today at 5:32 PM".
 * @param date - The date to format (can be a Date object, string, or number).
 * @returns A formatted timestamp string.
 */
export const formatTimestamp = (date: Date | string | number): string => {
  const dateToFormat = new Date(date);

  // 'p' là viết tắt của 'h:mm a' -> 5:32 PM
  const timeFormat = "p";

  if (isToday(dateToFormat)) {
    // format(date, "'Today at' h:mm a") -> "Today at 5:32 PM"
    return `Today at ${format(dateToFormat, timeFormat)}`;
  }

  if (isYesterday(dateToFormat)) {
    // format(date, "'Yesterday at' h:mm a") -> "Yesterday at 10:15 AM"
    return `Yesterday at ${format(dateToFormat, timeFormat)}`;
  }

  // 'P' là viết tắt của 'MM/dd/yyyy' -> 03/25/2024
  const dateFormat = "P";
  // format(date, "MM/dd/yyyy 'at' h:mm a") -> "03/25/2024 at 11:20 AM"
  return `${format(dateToFormat, dateFormat)} at ${format(
    dateToFormat,
    timeFormat
  )}`;
};
