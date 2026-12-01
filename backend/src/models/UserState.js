import mongoose from 'mongoose';

const bookmarkSchema = new mongoose.Schema(
  {
    articleId: { type: String, required: true },
    articleSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    savedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const historySchema = new mongoose.Schema(
  {
    articleId: { type: String, required: true },
    articleSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    viewedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userStateSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true, default: 'default-user' },
    bookmarks: { type: [bookmarkSchema], default: [] },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true }
);

const UserState = mongoose.models.UserState || mongoose.model('UserState', userStateSchema);

export default UserState;
