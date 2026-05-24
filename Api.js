
function checkoutBook(bookId, userId) {
  if (!getBookData_(bookId)) {
    return { success: false, message: "Book not in catalog" };
  }

  const bookIsCheckedOutData = getBookLastCheckoutData_(bookId);
  if (bookIsCheckedOutData && bookIsCheckedOutData["RETORNAT"] === "") {
    return { success: false, message: `Book is checked out by ${bookIsCheckedOutData["ESTUDIANT"]}` };
  }

  writeTransaction(bookId, userId, "Checkout");
  return { success: true, message: `Book successfully checked out to ${userId}` };
}



function returnBook(bookId, userId) {
  if (!getBookData_(bookId)) {
    return { success: false, message: "Book not in catalog" };
  }

  const bookIsCheckedOutData = getBookLastCheckoutData_(bookId);
  if (!bookIsCheckedOutData || bookIsCheckedOutData["RETORNAT"] !== "") {
    return { success: false, message: `Book not currently checked out ${bookIsCheckedOutData["ESTUDIANT"]}` };
  }

  writeTransaction(bookId, userId, "Return");
  return { success: true, message: "Book returned" };
}