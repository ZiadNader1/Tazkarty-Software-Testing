set -e
cd backend
node_modules/.bin/eslint src/models/{PromoCode,Review,Seat}.js src/controllers/{promoCode,review,seatLock,event}Controller.js qa/*.mjs
