// What the time of year does to the view.

/** Kolkata's monsoon. */
export const isMonsoon = (day) => day.slice(5, 7) >= '06' && day.slice(5, 7) <= '09';

/** Strings of lights go up around Kali Puja and Diwali, and again for the end of the year. */
export function hasLights(day) {
  const date = day.slice(5);
  return (date >= '10-15' && date <= '11-15') || date >= '12-20' || date <= '01-02';
}
