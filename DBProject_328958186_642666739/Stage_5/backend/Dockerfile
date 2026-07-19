# השתמשנו בגרסת Node יציבה שמתאימה ל-package.json שלך
FROM node:18-alpine

WORKDIR /usr/src/app

# העתקת קבצי הפקודות והתקנת התלויות
COPY package*.json ./
RUN npm install --only=production

# העתקת שאר קוד המקור של הממשק
COPY . .

# חשיפת הפורט של השרת (לפי ה-default בקוד שלך)
EXPOSE 5000

# הרצת השרת במצב פרודקשן כפי שהמרצה ביקשה (ללא פקודות חיצוניות)
CMD ["npm", "start"]