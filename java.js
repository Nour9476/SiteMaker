function addFunds(){
    // Ask user how much to add
    let amount = prompt("Enter amount to add to your wallet (USD):");
    if(!amount || isNaN(amount) || amount <= 0){
        alert("Invalid amount!");
        return;
    }

    amount = parseFloat(amount).toFixed(2);

    // Render PayPal button for this amount
    document.getElementById("paypal-add-funds").innerHTML = "";

    paypal.Buttons({
        createOrder: function(data, actions){
            return actions.order.create({
                purchase_units: [{
                    amount: { value: amount },
                    description: "Add funds to your wallet"
                }]
            });
        },
        onApprove: function(data, actions){
            return actions.order.capture().then(function(details){
                // Payment successful → add to wallet
                let balance = parseFloat(localStorage.getItem("balance")) || 0;
                balance += parseFloat(amount);
                localStorage.setItem("balance", balance.toFixed(2));

                updateBalanceUI();

                alert("Funds added! New balance: $" + balance.toFixed(2));

                // Remove PayPal button
                document.getElementById("paypal-add-funds").innerHTML = "";
            });
        },
        onError: function(err){
            console.error(err);
            alert("Payment failed. Try again.");
        }
    }).render("#paypal-add-funds");
}

function confirmBuy(){
  let balance = parseFloat(localStorage.getItem("balance"));
  let price = parseFloat(selectedProduct.price);

  if(balance < price){
      alert("Not enough balance! Please add funds to your wallet.");
      return;
  }

  balance -= price;
  localStorage.setItem("balance", balance.toFixed(2));
  updateBalanceUI();

  // Add to library
  let library = JSON.parse(localStorage.getItem("library")) || [];
  library.push(selectedProduct);
  localStorage.setItem("library", JSON.stringify(library));

  // Remove from marketplace
  products = products.filter(p => p.title !== selectedProduct.title);
  localStorage.setItem("products", JSON.stringify(products));

  renderProducts();
  renderLibrary();

  alert(`Purchased ${selectedProduct.title}!\nNew Balance: $${balance.toFixed(2)}`);
  closeModal();
}

// OPEN BUY UI
function openBuyUI(index){
  selectedProduct = products[index];

  document.getElementById("buyTitle").textContent = selectedProduct.title;
  document.getElementById("buyImage").src = selectedProduct.image;
  document.getElementById("buyDesc").textContent = selectedProduct.description;
  document.getElementById("buyPrice").textContent = selectedProduct.price;
  document.getElementById("buyBalance").textContent = parseFloat(localStorage.getItem("balance")).toFixed(2);

  document.getElementById("buyPanel").style.display = "block";
}

function closeBuyUI(){
  document.getElementById("buyPanel").style.display = "none";
}

function confirmBuyUI(){
  let balance = parseFloat(localStorage.getItem("balance"));
  let price = parseFloat(selectedProduct.price);
  if(balance < price){
    alert("Not enough balance! Please add funds.");
    return;
  }

  balance -= price;
  localStorage.setItem("balance", balance.toFixed(2));
  updateBalanceUI();

  // Add to library
  let library = JSON.parse(localStorage.getItem("library")) || [];
  library.push(selectedProduct);
  localStorage.setItem("library", JSON.stringify(library));

  // Remove from marketplace
  products = products.filter(p => p.title !== selectedProduct.title);
  localStorage.setItem("products", JSON.stringify(products));
  renderProducts();

  alert(`Purchased ${selectedProduct.title}!\nNew Balance: $${balance.toFixed(2)}`);
  closeBuyUI();
}

// Simulate adding money
function addFunds(amount){
    let balance = parseFloat(localStorage.getItem("balance") || 0);
    balance += amount;
    localStorage.setItem("balance", balance.toFixed(2));
    updateBalanceUI();
    alert(`Added $${amount} to wallet. New balance: $${balance.toFixed(2)}`);
}

// Simulate buying website
function confirmBuy(){
    let balance = parseFloat(localStorage.getItem("balance") || 0);
    let price = parseFloat(selectedProduct.price);
    if(balance < price){
        alert("Not enough balance!");
        return;
    }
    balance -= price;
    localStorage.setItem("balance", balance.toFixed(2));
    updateBalanceUI();
    alert(`Purchased ${selectedProduct.title} for $${price}!`);
}

import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const db = getFirestore(app);

async function initUserData(userId, email) {
    const userRef = doc(db, "users", userId);
    const docSnap = await getDoc(userRef);

    if (!docSnap.exists()) {
        // New user → give $5
        await setDoc(userRef, { 
            email: email,
            balance: 5, 
            library: [], 
            createdAt: Date.now() 
        });
        return { balance: 5, library: [] };
    } else {
        return docSnap.data(); // return existing balance/library
    }
}

async function updateBalance(userId, newBalance) {
    const userRef = doc(db, "users", userId);
    await setDoc(userRef, { balance: newBalance }, { merge: true });
}

signInWithEmailAndPassword(auth, email, password)
.then(async (userCredential) => {
    const user = userCredential.user;
    const balance = await initUserData(user.uid);
    console.log("User balance:", balance);
});

if(!localStorage.getItem("balance")){
    localStorage.setItem("balance", "0");
}

import { addDoc, collection } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

const auth = getAuth();

async function buyProduct() {

  const user = auth.currentUser;

  if (!user) {
    alert("Login first");
    return;
  }

  await addDoc(collection(db, "purchases"), {
    buyerId: user.uid,
    developerId: "DEV_UID_HERE",
    price: 10
  });

  alert("Purchase sent ✅");
}

import { addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// inside confirmBuy after validations and before closing modal:
await addDoc(collection(db, "purchases"), {
  buyerId: currentUserId,
  developerId: selectedProduct.sellerId || "unknown", // ensure sellerId exists on marketplace docs
  productId: selectedProduct.id,
  price: Number(selectedProduct.price || 0),
  createdAt: serverTimestamp(),
  status: "pending" // optional, function will change it
});
