const requestId = new URLSearchParams(window.location.search).get("request_id");

if (requestId) {
  const container = document.getElementById("request-id");

  if (container) {
    container.textContent = "Request ID: " + requestId;
  }
}
