@echo off

cd backend
call npm install

cd ..\frontend
call npm install

cd ..

psql -U postgres -c "CREATE DATABASE smarthotel;"

psql -U postgres -d smarthotel -f database\schema.sql

start cmd /k "cd backend && npm run dev"

start cmd /k "cd frontend && npm run dev"
