import React, { useState } from "react";
import Chat from "./Chat";
import Login from "./Login";

function App() {
  const [user, setUser] = useState(localStorage.getItem("username"));

  return (
    <div>
      {user ? <Chat user={user} /> : <Login setUser={setUser} />}
    </div>
  );
}

export default App;
