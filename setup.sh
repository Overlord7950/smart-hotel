#!/bin/bash

cd backend
npm install

cd ../frontend
npm install

cd ..

createdb -U postgres smarthotel

psql -U postgres -d smarthotel -f database/schema.sql

cd backend
npm run dev &

cd ../frontend
npm run dev &

wait
