

## Rencana kedepan (*BELUM ACCEPTED*)

### 1. Manajemen File Referensi
> Kita bisa upload file referensi (PDF, DOCX, TXT, dll) dan AI bisa membaca file tersebut untuk membantu proses penulisan.

Ketika upload file, text text akan diekstrak menjadi node-node. setiap node yang sudah dibuat akan langsung dibikin embeddingnya, jadi table untuk file management ada kolom yng tipenya vektor.z

Ketika suggestion dilakukan, node node juga akan dipindai dalam RAG dengan mencari node node yang mirip dengan prompt yang diberikan atau paragraf yang ada.