# PriceDad

PriceDad is a price comparison API that helps you find the best prices for your groceries across Blinkit and Zepto.

## Features

- Compare prices for a given product.
- Get a list of similar products from both platforms.
- Uses a Large Language Model to intelligently match products.

## API Endpoints

### `POST /search`

This is the main endpoint for searching and comparing products.

**Request Body:**

```json
{
  "location": "your_location",
  "product": "product_to_search"
}
```

**Response Body:**

```json
{
  "location": "your_location",
  "product": "product_to_search",
  "compared": {
    "product_name": {
      "zepto": {
        "name": "Product Name on Zepto",
        "price": 100,
        "image": "image_url"
      },
      "blinkit": {
        "name": "Product Name on Blinkit",
        "price": 105,
        "image": "image_url"
      }
    }
  }
}
```

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/)
- A [Groq API key](https://console.groq.com/keys)

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/your-username/pricedad.git
    cd pricedad
    ```
2.  Install the dependencies:
    ```bash
    bun install
    ```
3.  Create a `.env` file and add your Groq API key:
    ```
    GROQ_API_KEY=your_groq_api_key
    ```

### Running the Server

```bash
bun run server.ts
```

The server will start on `http://localhost:3000`.

## How to Use

You can use `curl` or any API client to interact with the API.

```bash
curl -X POST http://localhost:3000/search \
  -H "Content-Type: application/json" \
  -d '{
    "location": "Delhi",
    "product": "Milk"
  }'
```
