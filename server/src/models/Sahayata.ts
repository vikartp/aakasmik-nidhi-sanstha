import mongoose, { Document, Schema } from "mongoose";

export interface IRepaymentItem {
    _id?: mongoose.Types.ObjectId;
    amount: number;
    date: Date;
    note?: string;
    recordedBy: string;
    createdAt?: Date;
}

export interface ISahayata extends Document {
    memberId: mongoose.Types.ObjectId;
    memberName: string;
    amount: number;
    givenDate: Date;
    description?: string;
    repaymentDate?: Date;
    repaidAmount?: number;
    repayments?: IRepaymentItem[];
    status: 'pending' | 'partial' | 'repaid';
    proofUrl?: string;
    proofPublicId?: string;
    proofType?: 'pdf' | 'image';
    updatedBy: string;
}

const repaymentItemSchema = new Schema<IRepaymentItem>(
    {
        amount: {
            type: Number,
            required: true,
            min: 0.01,
        },
        date: {
            type: Date,
            required: true,
        },
        note: {
            type: String,
            required: false,
            default: "",
        },
        recordedBy: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
    }
);

const sahayataSchema: Schema<ISahayata> = new Schema(
    {
        memberId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        memberName: {
            type: String,
            required: true,
        },
        amount: {
            type: Number,
            required: true,
        },
        givenDate: {
            type: Date,
            required: true,
        },
        description: {
            type: String,
            required: false,
        },
        repaymentDate: {
            type: Date,
            required: false,
        },
        repaidAmount: {
            type: Number,
            required: false,
            default: 0,
        },
        repayments: {
            type: [repaymentItemSchema],
            default: [],
        },
        status: {
            type: String,
            enum: ['pending', 'partial', 'repaid'],
            default: 'pending',
        },
        proofUrl: {
            type: String,
            required: false,
        },
        proofPublicId: {
            type: String,
            required: false,
        },
        proofType: {
            type: String,
            enum: ['pdf', 'image'],
            required: false,
        },
        updatedBy: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true, // Automatically manage createdAt and updatedAt fields
    }
);

export default mongoose.model<ISahayata>("Sahayata", sahayataSchema);
