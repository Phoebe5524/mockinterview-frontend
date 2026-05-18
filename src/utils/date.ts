export function isSunday(date = new Date()) {
  return date.getDay() === 0;
}

export function canEnterInterviewToday(isSundayCheckEnabled: boolean) {
  if (!isSundayCheckEnabled) {
    return true;
  }

  return isSunday();
}
