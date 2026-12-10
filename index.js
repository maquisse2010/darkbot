const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('DarkBot esta online! 🔥');
});

app.listen(PORT, () => {
  console.log('DarkBot a correr na porta ' + PORT);
});
