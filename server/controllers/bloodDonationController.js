import BloodDonor from "../models/BloodDonor.js";
import BloodRequest from "../models/BloodRequest.js";
import User from "../models/User.js";

export const getDonors = async (_req, res) => {
  try {
    const donors = await BloodDonor.find().sort({ createdAt: -1 });
    res.json(donors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createDonor = async (req, res) => {
  try {
    const donor = await BloodDonor.create({ ...req.body, user: req.user?.id });
    res.status(201).json(donor);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getRequests = async (req, res) => {
  try {
    const filter = {};
    if (req.query.bloodGroup) filter.bloodGroup = req.query.bloodGroup;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.hospitalId) filter.hospitalId = req.query.hospitalId;

    const requests = await BloodRequest.find(filter).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createRequest = async (req, res) => {
  try {
    const user = req.user?.id ? await User.findById(req.user.id) : null;
    const requestData = {
      ...req.body,
      user: req.user?.id,
      postedByRole: user?.role || req.user?.role || req.body.postedByRole || "hospital",
    };

    // If hospital user, automatically fill hospital details if not present
    if (user?.role === "hospital" && user?.hospitalDetails) {
      if (!requestData.hospitalName) requestData.hospitalName = user.name;
      if (!requestData.hospitalAddress) requestData.hospitalAddress = user.hospitalDetails.address;
      if (!requestData.lat && user.hospitalDetails.lat) requestData.lat = user.hospitalDetails.lat;
      if (!requestData.lng && user.hospitalDetails.lng) requestData.lng = user.hospitalDetails.lng;
      if (!requestData.contact && user.hospitalDetails.emergencyContact) {
        requestData.contact = user.hospitalDetails.emergencyContact;
      }
      requestData.hospitalId = user._id.toString();
    }

    const request = await BloodRequest.create(requestData);
    res.status(201).json(request);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateRequestStatus = async (req, res) => {
  try {
    const request = await BloodRequest.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!request) return res.status(404).json({ message: "Request not found" });
    res.json(request);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteRequest = async (req, res) => {
  try {
    const request = await BloodRequest.findByIdAndDelete(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    res.json({ message: "Request deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
