import { test, expect } from "@playwright/test";
import { occurrenceDate } from "../app/lib/calendar-recurrence";

test("recurring local time survives daylight saving changes", () => {
  expect(
    occurrenceDate(
      new Date("2027-03-13T14:00:00Z"),
      "daily",
      1,
      "America/New_York",
    ).toISOString(),
  ).toBe("2027-03-14T13:00:00.000Z");
  expect(
    occurrenceDate(
      new Date("2027-11-06T13:00:00Z"),
      "daily",
      1,
      "America/New_York",
    ).toISOString(),
  ).toBe("2027-11-07T14:00:00.000Z");
  expect(
    occurrenceDate(
      new Date("2027-01-31T09:00:00Z"),
      "monthly",
      1,
      "UTC",
    ).toISOString(),
  ).toBe("2027-02-28T09:00:00.000Z");
});
