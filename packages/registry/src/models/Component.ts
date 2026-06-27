import mongoose, { Schema, Document } from 'mongoose';

export interface IComponentVersion {
  version: string;
  files: { name: string; content: string; type: string }[];
  manifest: Record<string, unknown>;
  createdAt: Date;
  testResults?: { passed: number; failed: number; skipped: number };
  dependencies?: Record<string, string>;
}

export interface IComponent extends Document {
  name: string;
  description: string;
  owner: mongoose.Types.ObjectId;
  framework: 'react' | 'vue' | 'angular' | 'vanilla' | 'svelte' | 'solid';
  tags: string[];
  isPublic: boolean;
  latestVersion: string;
  versions: IComponentVersion[];
  downloads: number;
  stars: number;
  keywords: string[];
  homepage?: string;
  repository?: string;
  license?: string;
  createdAt: Date;
  updatedAt: Date;
}

const componentVersionSchema = new Schema<IComponentVersion>(
  {
    version: { type: String, required: true },
    files: [
      {
        name: { type: String, required: true },
        content: { type: String, required: true },
        type: { type: String, required: true },
      },
    ],
    manifest: { type: Schema.Types.Mixed, default: {} },
    dependencies: { type: Schema.Types.Mixed },
    testResults: {
      passed: Number,
      failed: Number,
      skipped: Number,
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const componentSchema = new Schema<IComponent>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, maxlength: 500 },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    framework: {
      type: String,
      enum: ['react', 'vue', 'angular', 'vanilla', 'svelte', 'solid'],
      required: true,
    },
    tags: [{ type: String, trim: true, lowercase: true }],
    isPublic: { type: Boolean, default: true },
    latestVersion: { type: String, default: '0.0.1' },
    versions: [componentVersionSchema],
    downloads: { type: Number, default: 0 },
    stars: { type: Number, default: 0 },
    keywords: [{ type: String, trim: true, lowercase: true }],
    homepage: String,
    repository: String,
    license: String,
  },
  { timestamps: true }
);

componentSchema.index({ name: 1, owner: 1 }, { unique: true });
componentSchema.index({ tags: 1 });
componentSchema.index({ keywords: 1 });
componentSchema.index({ framework: 1 });
componentSchema.index({ name: 'text', description: 'text', keywords: 'text' });

export const Component = mongoose.model<IComponent>('Component', componentSchema);
