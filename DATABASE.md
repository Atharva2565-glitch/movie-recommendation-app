# 📊 Database Documentation

## 🎯 Overview
This movie recommendation application supports **two database systems**:
- **Primary**: MongoDB (Mongoose ODM) - used in production
- **Alternative**: MySQL/MariaDB (SQL dump provided) - for legacy/setup purposes

---

## 🔷 MongoDB Schema (Mongoose)

The application uses MongoDB with the following core collections:

### 1. **users** collection
```javascript
const userSchema = new Schema({
    fullname: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    created_at: { type: Date, default: Date.now },
});
```

### 2. **movies** collection
```javascript
const movieSchema = new Schema({
    id: { type: String, required: true, unique: true },    // TMDB movie ID
    title: { type: String, required: true },
    poster_path: { type: String },
    vote_average: { type: Number, default: 0 },
    release_date: { type: String },
    overview: { type: String },
    genres: [{
        id: Number,
        name: String,
    }],
    vote_count: { type: Number, default: 0 },
}, { timestamps: true });
```

### 3. **reviews** collection
```javascript
const reviewSchema = new Schema({
    user_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    movie_id: { type: String, required: true },
    movie_title: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    review: { type: String, maxlength: 1000 },
}, { timestamps: true });
```

### 4. **watchlist** collection
```javascript
const watchlistSchema = new Schema({
    user_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    movie_id: { type: String, required: true },
    movie_title: { type: String, required: true },
    poster: { type: String },
}, { timestamps: true });
```

### 5. **history** collection
- Tracks watched movies per user

### 6. **ratings** collection
- Movie rating tracking

### 7. **recommendations** collection
- Generated movie recommendations

### 8. **watching** collection
- Currently watching status

### 9. **friends** collection
- User connections/social graph

---

## � SQL Database (MariaDB/MySQL)

For SQL mode, the database structure is defined in `database/movie_recommender.sql`:

### Table Structure

#### `genres` table
```sql
CREATE TABLE `genres` (
  `id` int NOT NULL AUTO_INCREMENT,
  `genre_name` varchar(50) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `genre_name` (`genre_name`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```
**Sample data** (10 genres):
- 1: Action
- 2: Adventure
- 3: Animation
- 4: Comedy
- 5: Drama
- 6: Fantasy
- 7: Horror
- 8: Romance
- 9: Sci-Fi
- 10: Thriller

#### `movies` table
```sql
CREATE TABLE `movies` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `description` text,
  `genre_id` int DEFAULT NULL,
  `release_year` year DEFAULT NULL,
  `duration` int DEFAULT NULL,
  `rating` decimal(3,1) DEFAULT NULL,
  `poster_url` varchar(500) DEFAULT NULL,
  `trailer_url` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `genre_id` (`genre_id`),
  CONSTRAINT `movies_ibfk_1` FOREIGN KEY (`genre_id`) REFERENCES `genres` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### `users` table
```sql
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `fullname` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```
**Sample data** (2 users):
| id | fullname | email | password (bcrypt hash) | created_at |
|----|----------|-------|----------------------|------------|
| 1 | Atharva Suryawanshi | atharva@gmail.com | $2b$10$d0TvnXIG1wRrAC2H/EVrw..5qXcl9yIGpTZuYrDh7Oyq8xwwdbQ6i | 2026-07-18 10:32:54 |
| 2 | Atharva Suryawanshi | suryawanshiatharva623@gmail.com | $2b$10$oXzxnt37jr8t4aD16jrCJu3TqgvB66CaQNGvXg7m24ddDEN9jfR1u | 2026-07-18 10:38:53 |

#### `watchlist` table
```sql
CREATE TABLE `watchlist` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `movie_id` varchar(30) NOT NULL,
  `movie_title` varchar(255) NOT NULL,
  `poster` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `watchlist_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

#### `reviews` table *(extra)*
```sql
CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    movie_title VARCHAR(255) NOT NULL,
    rating INT NOT NULL,
    review TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

#### `watch_history` table *(extra)*
```sql
CREATE TABLE IF NOT EXISTS watch_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    poster VARCHAR(500),
    watched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

---

## � ER Diagram (Entity-Relationship)

### MongoDB Relationships
```
 users ↔ movies      (many-to-many via reviews/watchlist)
 users ↔ reviews      (1-to-many: one user has many reviews)
 users ↔ watchlist    (1-to-many: one user has many watchlist items)
 users ↔ history      (1-to-many: one user has many history entries)
```

### SQL Relationships
```
 users ──────┐
     │           │
     │           │
 genres ──────┘
     │           │
     │           │
 movies ──────┘
     │           │
     │           │
 watchlist ──▶ users (user_id, ON DELETE CASCADE)
     │
     │
 reviews ───▶ users (user_id, ON DELETE CASCADE)
     │
     │
 watch_history ──▶ users (user_id, ON DELETE CASCADE)
```

**Text-based ER Diagram:**
```mermaid
erDiagram
    USER ||--|{ REVIEW : writes
    USER ||--|{ WATCHLIST : adds
    USER ||--|{ WATCH_HISTORY : watches
    USER ||--|{ RATING : rates
    
    GENRE ||--|{ MOVIE : contains
    
    MOVIE }|--|{ REVIEW : receives
    MOVIE }|--|{ WATCHLIST : added-to
    MOVIE }|--|{ WATCH_HISTORY : tracked
    
    USER {
        int id PK
        varchar fullname
        varchar email UK
        varchar password
        datetime created_at
    }
    
    GENRE {
        int id PK
        varchar genre_name UK
    }
    
    MOVIE {
        int id PK
        varchar title
        text description
        int genre_id FK
        year release_year
        int duration
        decimal rating
        varchar poster_url
        varchar trailer_url
        datetime created_at
    }
    
    WATCHLIST {
        int id PK
        int user_id FK
        varchar movie_id
        varchar movie_title
        varchar poster
        datetime created_at
    }
    
    REVIEW {
        int id PK
        int user_id FK
        int movie_id FK
        varchar movie_title
        int rating
        text review
        datetime created_at
    }
    
    WATCH_HISTORY {
        int id PK
        int user_id FK
        int movie_id FK
        varchar title
        varchar poster
        datetime watched_at
    }
```

---

## 📝 Sample Records

### MongoDB (No SQL - documents vary by data)

### MySQL Sample Records

#### `genres` table
| id | genre_name |
|----|------------|
| 1 | Action |
| 2 | Adventure |
| 3 | Animation |
| 4 | Comedy |
| 5 | Drama |
| 6 | Fantasy |
| 7 | Horror |
| 8 | Romance |
| 9 | Sci-Fi |
| 10 | Thriller |

#### `users` table
| id | fullname | email | password | created_at |
|----|----------|-------|----------|------------|
| 1 | Atharva Suryawanshi | atharva@gmail.com | $2b$10$... | 2026-07-18 10:32:54 |
| 2 | Atharva Suryawanshi | suryawanshiatharva623@gmail.com | $2b$10$... | 2026-07-18 10:38:53 |

#### `movies` table *(structure only - no sample movies from TMDB API)*
| id | title | genre_id | release_year | duration | rating | poster_url | trailer_url | created_at |
|----|-------|----------|--------------|----------|--------|------------|-------------|------------|

#### `watchlist` sample *(hypothetical)*
| id | user_id | movie_id | movie_title | poster | created_at |
|----|---------|----------|-------------|--------|------------|
| 1 | 1 | "tt1234567" | "Inception" | "/poster.jpg" | 2026-07-20 |

#### `reviews` sample *(hypothetical)*
| id | user_id | movie_id | movie_title | rating | review | created_at |
|----|---------|----------|-------------|--------|--------|------------|
| 1 | 1 | "tt1234567" | "Inception" | 5 | "Great!" | 2026-07-20 |

#### `watch_history` sample *(hypothetical)*
| id | user_id | movie_id | title | poster | watched_at |
|----|---------|----------|-------|--------|------------|
| 1 | 1 | "tt1234567" | "Inception" | "/poster.jpg" | 2026-07-20 |

---

## 🚀 Database Setup

### MongoDB
```bash
# Install dependencies
npm install

# Ensure .env has MONGODB_URI
# Start the app
npm run dev
```

### MySQL/MariaDB
```bash
# Using the provided setup script
bash database/start-db.sh

# Or manually:
# 1. Install MariaDB
# 2. Create database: CREATE DATABASE movie_recommender;
# 3. Import SQL: mysql -u root -p movie_recomminder < database/movie_recommender.sql
# 4. Import extra tables: mysql -u root -p movie_recomminder < database/schema-extra.sql
```

---

## 🔐 Security Notes

- **Passwords**: Stored as bcrypt hashes (2b$10$ prefix)
- **Emails**: Unique constraint in both MongoDB and SQL
- **Foreign Keys**: Enforced in SQL (ON DELETE CASCADE for watchlist/reviews/history)
- **Timestamps**: Auto-generated in both systems