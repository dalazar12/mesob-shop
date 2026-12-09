export type Category = { id: string; name: string; slug: string };
export type Product = {
  id: string; name: string; description: string | null; price: number; stock: number;
  image_url: string | null; category_id: string | null; featured: boolean;
};
