export const formatDate = (date: Date | string, locale = 'en') =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(date));
