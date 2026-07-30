import bcrypt from 'bcrypt';

const password = process.argv[2] || 'Password@123';

bcrypt.hash(password, 10).then((hash) => {
  console.log(`Password: ${password}`);
  console.log(`Hash: ${hash}`);
});
